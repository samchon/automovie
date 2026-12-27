import {
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";

import { writeDerivative } from "../tree-sweep/writeDerivative";
import type { ILoopMeasure } from "./ILoopMeasure";
import type { IPlacedBox } from "./IPlacedBox";
import type { IRigBox } from "./IRigBox";

const RADIAN: number = Math.PI / 180;

/**
 * Tell for each parameter of a box what it changes in all misses of the loops, for one resolution
 * of it. One that moves nothing changes nothing.
 *
 * Each coordinate moves a link by the column of its joint, and what follows a parameter goes along
 * with the slope of its law. So both links of a loop are moved to both sides from the one pose that
 * was placed, and no other pose is needed. At a border of a law the slope between both sides counts.
 *
 * @param resolution Change of each parameter that moves the parts by one small length.
 */
export function slopeLoops(
  loops: readonly ILoopMeasure[],
  { rig, coordinates: { rules }, parameters }: IRigBox,
  { values, swept }: IPlacedBox,
  resolution: Float64Array,
): readonly (readonly number[])[] {
  const columns: ReadonlyMap<number, Float64Array> = new Map(
    [...new Set(loops.flatMap(({ a, b }) => [a, b]))].map((link) => [
      link,
      writeDerivative(rig, swept, link),
    ]),
  );
  const laws = rules.map(({ coordinate, coupling }) => ({
    coordinate,
    slopes: AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, coordinate, values)!.slopes,
  }));
  const width: number = 6 + rig.coordinates.length;
  const rates: Float64Array = new Float64Array(rig.coordinates.length);
  const moved: Float64Array = swept.frames.slice();
  const turn: Float64Array = new Float64Array(4);
  return parameters.map((parameter, index) => {
    const step: number = resolution[index]!;
    rates.fill(0);
    rates[parameter] = 1;
    for (const { coordinate, slopes } of laws)
      rates[coordinate] = slopes.reduce((sum, { leader, falling, growing }) =>
        sum + ((falling + growing) / 2) * rates[leader]!, 0);
    const [before, after]: readonly (readonly number[])[] = [-1, 1].map((
      side,
    ) =>
      loops.flatMap(({ a, b, miss }) => {
        move(a, step === Infinity ? 0 : side * step);
        move(b, step === Infinity ? 0 : side * step);
        return miss(moved);
      }));
    return after!.map((value, row) => (value - before![row]!) / 2);
  });

  /** Move a link by a way of the parameter whose rates are written. */
  function move(link: number, way: number): void {
    const column: Float64Array = columns.get(link)!;
    /** One of the three shifts or three turns, the latter in degrees. */
    const along = (row: number): number => {
      let sum: number = 0;
      for (let coordinate: number = 0; coordinate < rates.length; ++coordinate)
        sum += column[row * width + 6 + coordinate]! * rates[coordinate]!;
      return way * sum;
    };
    const at: number = 7 * link;
    for (let axis: number = 0; axis < 3; ++axis)
      moved[at +
      axis] = swept.frames[at +
      axis]! + along(axis);
    AutoMovieGeometryRotationVectorOperations.turnOfVector(
      RADIAN * along(3),
      RADIAN * along(4),
      RADIAN * along(5),
      turn,
      0,
    );
    AutoMovieGeometryRotationVectorOperations.multiplyTurns(
      turn,
      0,
      swept.frames,
      at + 3,
      moved,
      at + 3,
    );
  }
}
