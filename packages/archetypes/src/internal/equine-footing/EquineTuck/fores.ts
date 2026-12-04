import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IFores } from "./IFores";
import { prepare } from "./prepare";
import { hind } from "./hind";

/**
 * The four limbs' prepared tucks.
 * Parameter limbs: The neutral limb chains.
 * Parameter withers: The height at the withers, metres.
 * Returns: The fore and hind tucks.
 */
export function fores(
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >,
  withers: number,
): IFores {
  return {
    leftFore: prepare(limbs.leftFore),
    rightFore: prepare(limbs.rightFore),
    leftHind: hind(limbs.leftHind, withers),
    rightHind: hind(limbs.rightHind, withers),
  };
}
