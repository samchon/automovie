import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { CREATE_CONSTRUCTION_PROFILE_GRID_CELLS } from "../construction-profile/CREATE_CONSTRUCTION_PROFILE_GRID_CELLS";
import { radialDirections } from "./radialDirections";

/** A circular patch of a square lattice, in column order from left to right. */
export function gridHoles({
  rings, pitch, radius, segments, center = { x: 0, y: 0 },
}: IAutoMovieModelShapeExtrusion.IHoleGrid): IAutoMovieVector2[][] {
  if (!Number.isSafeInteger(rings) || rings < 0 ||
      !Number.isSafeInteger(segments) || segments < 3)
    throw new RangeError("A hole grid needs whole counts of zero or more rings and at least three sides");
  if (pitch <= 0 || radius <= 0 || pitch === Infinity || radius === Infinity)
    throw new RangeError("A hole grid needs a positive finite pitch and radius");
  // The inscribed diamond bounds both the loop and its exact integer arithmetic.
  const capacity = Math.floor(CREATE_CONSTRUCTION_PROFILE_GRID_CELLS / segments);
  if (1 + 2 * rings * (rings + 1) > capacity)
    throw new RangeError("Hole grid resolution exceeds capacity");
  const reach = (i: number): number => Math.floor(Math.sqrt(rings * rings - i * i));
  let count = 0;
  for (let i = -rings; i <= rings; ++i) count += 2 * reach(i) + 1;
  if (count > capacity) throw new RangeError("Hole grid resolution exceeds capacity");

  const rim = radialDirections(segments).map(({ x, y }) => ({ x: x * radius, y: y * radius }));
  const holes: IAutoMovieVector2[][] = [];
  for (let i = -rings; i <= rings; ++i) {
    const x = center.x + i * pitch;
    const last = reach(i);
    for (let j = -last; j <= last; ++j) {
      const y = center.y + j * pitch;
      // The farthest rim point of a large lattice can overflow.
      if (Math.abs(x) + radius === Infinity || Math.abs(y) + radius === Infinity)
        throw new RangeError("A hole grid must have finite coordinates");
      holes.push(rim.map((p) => ({ x: x + p.x, y: y + p.y })));
    }
  }
  return holes;
}
