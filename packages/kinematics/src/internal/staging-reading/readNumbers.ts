import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
  IAutoMovieStagingNumber,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainStatement } from "./PlainStatement";
import { isSameUnkeyedDraw } from "./isSameUnkeyedDraw";
import { mapStatement } from "./mapStatement";
import { readFrame } from "./readFrame";
import { readNumber } from "./readNumber";

/** Write a statement with plain numbers, each within its bounds, and refuse a field that nothing reads. */
export function readNumbers(
  reading: IReading,
  entry: IReadingEntry,
): PlainStatement {
  const { report } = reading;
  return mapStatement(
    entry.node,
    entry.segments,
    ({ field, value, segments, owners }): unknown => {
      switch (field.type) {
        case "number": {
          const owner = owners[owners.length - 1];
          const aligned: IAutoMovieStagingNumber =
            segments[segments.length - 1] === "most" &&
            owner !== undefined &&
            isSameUnkeyedDraw(owner["least"], value)
              ? {
                  ...value,
                  key: [...segments.slice(entry.segments.length, -1), "least"].join("."),
                }
              : (value as IAutoMovieStagingNumber);
          return readNumber(
            reading,
            entry,
            segments,
            aligned,
            field.bounds,
          );
        }
        case "vector":
          if (field.unit)
            Reading.checkDirection(report, segments, value as IAutoMovieVector3);
          return value;
        case "rotation":
          Reading.checkRotation(report, segments, value as IAutoMovieQuaternion);
          return value;
        case "transform":
          Reading.checkRotation(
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
        case "body":
        case "bounds":
        case "coordinate":
        case "directions":
        case "duration":
        case "interval":
        case "list":
        case "measure":
        case "moment":
        case "part":
        case "predicate":
        case "record":
        case "scalar":
        case "set":
        case "statement":
        case "union":
        case "until":
        case "value":
        case "window":
          return value;
      }
    },
    (segments: Reading.ReadingPath): void =>
      Reading.addFinding(report, {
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
