import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { XPBD_SPATIAL_INERTIA_AXES } from "./XPBD_SPATIAL_INERTIA_AXES";

/** Express a body's mass and inertia about the tree's spatial origin. */
export function readXpbdSpatialInertia(
  body: AutoMovieCoreXpbdBody,
  origin: IAutoMovieVector3,
): number[] {
  const result: number[] = new Array<number>(36).fill(0);
  if (!body.dynamic) return result;
  const m: number = body.mass();
  const c: IAutoMovieVector3 = subtractVector3(body.center, origin);
  const offset: number[] = [c.x, c.y, c.z];
  const cross: number[] = [0, -c.z, c.y, c.z, 0, -c.x, -c.y, c.x, 0];
  const inertia: (v: IAutoMovieVector3) => IAutoMovieVector3 =
    body.prepareWorldInertia();
  const square: number = dotVector3(c, c);
  for (let col: number = 0; col < 3; ++col) {
    const rotational: IAutoMovieVector3 = inertia(
      XPBD_SPATIAL_INERTIA_AXES[col]!,
    );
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
