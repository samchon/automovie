import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IEquineTuckFores } from "./IEquineTuckFores";
import { hindEquineTuck } from "./hindEquineTuck";
import { prepareEquineTuck } from "./prepareEquineTuck";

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
