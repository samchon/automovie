import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedRig,
  IAutoMovieStagingBodyStart,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { ReadingPath } from "./ReadingPath";
import { addShift } from "./addShift";
import { checkRotation } from "./checkRotation";
import { divideShare } from "./divideShare";
import { entryFrameNames } from "./entryFrameNames";
import { readFrame } from "./readFrame";
import { readNumber } from "./readNumber";
import { readShift } from "./readShift";
import { resolveCoordinate } from "./resolveCoordinate";
import { resolveFrame } from "./resolveFrame";
import { restValues } from "./restValues";

/** Read the state in which a body begins. `null` with the fault in the report. */
export function readStart(
  reading: IReading,
  reader: IReadingEntry,
  body: number,
  start: IAutoMovieStagingBodyStart,
): IAutoMovieResolvedBody.IStart | null {
  const rig: IAutoMovieResolvedRig = reading.rigs[body]!;
  const segments: ReadingPath = [...reader.segments, "start"];
  const values: Float64Array = restValues(rig);
  const rates: Float64Array = new Float64Array(rig.coordinates.length);
  const frame: IAutoMovieResolvedFrame | null = resolveFrame(
    entryFrameNames(reading, reader),
    reading.report,
    [...segments, "in"],
    readFrame(reading, reader, [...segments, "in"], start.in),
  );
  checkRotation(
    reading.report,
    [...segments, "place", "rotation"],
    start.place.rotation,
  );
  start.values?.forEach(({ of, axis, value, rate }, index: number): void => {
    const place: ReadingPath = [...segments, "values", index];
    const use: IAutoMovieResolvedCoordinateUse | null = resolveCoordinate(
      reading,
      place,
      {
        body: reading.staging.bodies[body]!.id,
        of,
        ...(axis === undefined ? {} : { axis }),
      },
    );
    const number: number = readNumber(
      reading,
      reader,
      [...place, "value"],
      value,
      {},
    );
    const speed: number = rate === undefined
      ? 0
      : readNumber(reading, reader, [...place, "rate"], rate, {});
    const parts = use === null
      ? null
      : divideShare(
          reading.report,
          [...place, "value"],
          rig,
          use,
          number,
          speed,
        );
    use?.coordinates.forEach((coordinate: number, part: number): void => {
      if (parts === null) return;
      values[coordinate] = parts.values[part]!;
      rates[coordinate] = parts.rates[part]!;
    });
  });
  return frame === null
    ? null
    : {
        in: frame,
        place: start.shift === undefined
          ? start.place
          : {
              ...start.place,
              position: addShift(
                start.place.position,
                readShift(reading, reader, [...segments, "shift"], start.shift),
              ),
            },
        values,
        rates,
        velocity: start.velocity ?? null,
      };
}
