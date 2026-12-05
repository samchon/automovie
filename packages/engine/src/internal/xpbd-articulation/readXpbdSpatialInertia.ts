import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Express a body's mass and inertia about the tree's spatial origin. */
export function readXpbdSpatialInertia(
  body: AutoMovieEngineXpbdBody,
  origin: IAutoMovieVector3,
): number[] {
  const result: number[] = new Array<number>(36).fill(0);
  if (!body.dynamic) return result;
  const m: number = body.mass();
  const c: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    body.center,
    origin,
  );
  const offset: number[] = [c.x, c.y, c.z];
  const cross: number[] = [0, -c.z, c.y, c.z, 0, -c.x, -c.y, c.x, 0];
  const inertia: (v: IAutoMovieVector3) => IAutoMovieVector3 =
    body.prepareWorldInertia();
  const square: number = AutoMovieEngineVector3.dot(c, c);
  for (let col: number = 0; col < 3; ++col) {
    const rotational: IAutoMovieVector3 = inertia(AXES[col]!);
    const values: number[] = [rotational.x, rotational.y, rotational.z];
    for (let row: number = 0; row < 3; ++row) {
      const shift: number =
        (row === col ? square : 0) -
        offset[row]! * offset[col]!;
      result[row * 6 + col] = values[row]! + m * shift;
      result[row * 6 + col + 3] = m * cross[row * 3 + col]!;
      result[(row + 3) * 6 + col] = m * cross[col * 3 + row]!;
      result[(row + 3) * 6 + col + 3] = row === col ? m : 0;
    }
  }
  return result;
}

/**
 * The 3x3 identity's columns.
 */
const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];
