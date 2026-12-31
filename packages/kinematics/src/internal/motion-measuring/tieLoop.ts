import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieDirection,
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IMovedFrame } from "../statement-measuring/IMovedFrame";
import { compareFrames } from "../statement-measuring/compareFrames";
import type { IMovedBody } from "./IMovedBody";
import { carriesLink } from "./carriesLink";
import { composePlaces } from "./composePlaces";

/**
 * Write what a closed loop of joints asks of the rates of its coordinates at one moment.
 *
 * Each direction that it holds is one row: the sum of the factors times the rates is 0, in metres and
 * radians per second. A direction along which no joint of the loop can move gives no row, as in the
 * plane of a linkage the one across it. One that is open or has room gives none either.
 *
 * @returns One factor for each coordinate of the rig in each row.
 */
export function tieLoop(
  rig: IAutoMovieResolvedRig,
  { freedoms, links, parted }: IMovedBody,
  { a, b, hold }: IAutoMovieResolvedRig.ILoop,
): readonly Float64Array[] {
  const { cross, length, subtract } = AutoMovieGeometryVector3;
  const count: number = freedoms.length;
  // What moves both ends alike changes nothing between them.
  const between: readonly number[] = [...freedoms.keys()].filter((one) => {
    const { link } = rig.coordinates[one]!;
    return freedoms[one] !== null &&
      carriesLink(rig, parted, link, a.link) !== carriesLink(rig, parted, link, b.link);
  });
  const move = (
    { link, transform }: IAutoMovieResolvedRig.IFixed,
  ): IMovedFrame => {
    const at = composePlaces(links[link]!, transform);
    const columns: Float64Array = new Float64Array(6 * count);
    for (const one of between) {
      if (!carriesLink(rig, parted, rig.coordinates[one]!.link, link)) continue;
      const { axis, point, slides } = freedoms[one]!;
      const [shift, turn]: readonly [IAutoMovieVector3, IAutoMovieVector3] = slides
        ? [axis, NONE]
        : [cross(axis, subtract(at.position, point)), axis];
      [shift.x, shift.y, shift.z, turn.x, turn.y, turn.z].forEach(
        (value, row) => {
          columns[count * row + one] = value;
        },
      );
    }
    return { at, columns, drifts: false };
  };

  const values: readonly (number | null)[] = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.map(
    (name) => valueOf(hold[name]),
  );
  const asked: readonly (IAskedRange | null)[] = values.map((value) =>
    value === null
      ? null
      : { least: value, most: value, leastRate: 0, mostRate: 0 },
  );
  const end: IMovedFrame = move(b);
  const { change } = compareFrames(move(a), end, asked.slice(3));
  const arm: number = Math.max(0, ...between.map((one) => {
    const { point, slides } = freedoms[one]!;
    return slides ? 1 : length(subtract(end.at.position, point));
  }));
  return change.flatMap((rates, row): readonly Float64Array[] => {
    if (values[row] === null) return [];
    const factors: Float64Array = row < 3
      ? rates
      : rates.map((rate) => rate * AutoMovieGeometryQuaternion.DEG2RAD);
    const reach: number = row < 3 ? arm : 1;
    return factors.some((factor) => Math.abs(factor) > SLIGHT * reach)
      ? [factors]
      : [];
  });
}

/** The value at which a direction is held, or `null` where it is free or has room. */
function valueOf(stated: IAutoMovieDirection | undefined): number | null {
  if (stated === undefined) return 0;
  if (stated.type === "held")
    return typeof stated.value === "number" ? stated.value : null;
  return stated.type === "bounded" &&
    typeof stated.least === "number" &&
    stated.least === stated.most
    ? stated.least
    : null;
}

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Share of the greatest lever of a loop below which a rate is rounding. */
const SLIGHT: number = 1e-9;
