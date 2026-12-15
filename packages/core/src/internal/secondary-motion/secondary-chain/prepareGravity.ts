import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { ZERO } from "../../vectors/vector3/ZERO";
import type { IKnot } from "./IKnot";

/** Express the joint's world gravity once in each knot's centre space. */
export function prepareGravity(
  knots: readonly IKnot[],
  gravity: number,
): (knot: number) => IAutoMovieVector3 {
  if (gravity === 0) return (): IAutoMovieVector3 => ZERO;
  const down: IAutoMovieVector3 = { x: 0, y: -gravity, z: 0 };
  const pulls: IAutoMovieVector3[] = knots.map(
    ({ centre }: IKnot): IAutoMovieVector3 =>
      AutoMovieCoreQuaternion.rotateVector(centre.inverse, down),
  );
  return (knot: number): IAutoMovieVector3 => pulls[knot]!;
}
