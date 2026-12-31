import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieQuaternion,
  IAutoMovieStagingNumber,
  IAutoMovieStagingRotation,
  IAutoMovieStagingValue,
  IAutoMovieStagingVector3,
  IAutoMovieStagingWindow,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainStatement } from "./PlainStatement";
import { alignUnkeyedDraws } from "./alignUnkeyedDraws";
import { filledReader } from "./filledReader";
import { mapStatement } from "./mapStatement";
import { orientRotation } from "./orientRotation";
import { readFrame } from "./readFrame";
import { readMoment } from "./readMoment";
import { readNumber } from "./readNumber";
import { readVector } from "./readVector";

/** Write a statement with plain numbers, each within its bounds, and refuse a field that nothing reads. */
export function readNumbers(
  reading: IReading,
  entry: IReadingEntry,
): PlainStatement {
  const { report } = reading;
  const read = filledReader(reading, entry);
  return mapStatement(
    entry.node,
    entry.segments,
    ({ field, value, segments, owners }): unknown => {
      switch (field.type) {
        case "number": {
          const owner = owners[owners.length - 1];
          const aligned =
            segments[segments.length - 1] === "most" && owner?.["least"] !== undefined
              ? alignUnkeyedDraws(
                  reading,
                  owner["least"],
                  value as IAutoMovieStagingNumber,
                  segments.length,
                  [...segments.slice(entry.segments.length, -1), "least"],
                )
              : undefined;
          return readNumber(
            reading,
            entry,
            segments,
            value as IAutoMovieStagingNumber,
            field.bounds,
            aligned,
          );
        }
        case "vector": {
          const vector: IAutoMovieVector3 = readVector(
            value as IAutoMovieStagingVector3,
            segments,
            read,
          );
          if (field.unit) AutoMovieGeometryRigReadingOperations.checkDirection(report, segments, vector);
          return vector;
        }
        case "rotation": {
          const rotation: IAutoMovieQuaternion = orientRotation(
            report,
            segments,
            value as IAutoMovieStagingRotation,
            read,
          );
          AutoMovieGeometryRigReadingOperations.checkRotation(report, segments, rotation);
          return rotation;
        }
        case "transform":
          AutoMovieGeometryRigReadingOperations.checkRotation(
            report,
            [...segments, "rotation"],
            (value as { readonly rotation: IAutoMovieQuaternion }).rotation,
          );
          return value;
        case "frame":
          return readFrame(
            reading,
            entry,
            segments,
            value as IAutoMovieFrameReference,
          );
        case "values":
          return (value as readonly IAutoMovieStagingValue[]).map(
            ({ value: number, rate, ...rest }, index: number) => ({
              ...rest,
              value: readNumber(
                reading,
                entry,
                [...segments, index, "value"],
                number,
                {},
              ),
              ...(rate === undefined ? {} : { rate: readNumber(reading, entry, [...segments, index, "rate"], rate, {}) }),
            }),
          );
        case "moment":
          return readMoment(value as IAutoMovieInstantReference, segments, read);
        case "window":
        case "interval": {
          const window = value as IAutoMovieStagingWindow;
          if (window.type === "moment") {
            if (
              window.side !== undefined &&
              window.side !== "left" &&
              window.side !== "right"
            )
              AutoMovieGeometryRigReadingOperations.addFinding(report, {
                kind: "range",
                segments: [...segments, "side"],
                value: window.side,
                expected: '"left" or "right"',
                reason: `A moment side must be "left" or "right", not "${String(window.side)}".`,
                fix: 'Use "left" before a jump or "right" after it, or omit side.',
              });
            return { ...window, at: readMoment(window.at, [...segments, "at"], read) };
          }
          return {
            ...window,
            from: readMoment(window.from, [...segments, "from"], read),
            to: window.to && readMoment(window.to, [...segments, "to"], read),
          };
        }
        case "body":
        case "bounds":
        case "coordinate":
        case "directions":
        case "duration":
        case "list":
        case "measure":
        case "part":
        case "predicate":
        case "record":
        case "scalar":
        case "set":
        case "statement":
        case "union":
        case "until":
        case "value":
          return value;
      }
    },
    (segments: AutoMovieGeometryRigReadingOperations.ReadingPath): void =>
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "unsupported",
        segments,
        value: `${segments[segments.length - 1]}`,
        expected: `A field of a ${entry.node.type}`,
        reason: `Nothing reads the field "${segments[segments.length - 1]}" here.`,
        fix: "Remove it, or correct its name.",
        remedy: { at: segments },
      }),
  ) as PlainStatement;
}
