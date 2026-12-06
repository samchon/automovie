import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IEquineTuckFores } from "./IEquineTuckFores";
import { prepareEquineTuck } from "./prepareEquineTuck";
import { hindEquineTuck } from "./hindEquineTuck";

/**
 * The four limbs' prepared tucks.
 * @param limbs The neutral limb chains.
 * @param withers The height at the withers, metres.
 * @returns The fore and hind tucks.
 */
export function foresEquineTuck(
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >,
  withers: number,
): IEquineTuckFores {
  return {
    leftFore: prepareEquineTuck(limbs.leftFore),
    rightFore: prepareEquineTuck(limbs.rightFore),
    leftHind: hindEquineTuck(limbs.leftHind, withers),
    rightHind: hindEquineTuck(limbs.rightHind, withers),
  };
}
