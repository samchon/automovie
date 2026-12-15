import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPosePlaced } from "../equine-body-placement/IEquineBodyPosePlaced";

/**
 * Four hooves on their anchors at zero fold.
 * @param anchors Each hoof's terminal endpoint, base model space.
 * @returns The four placed limbs.
 */
export function placedEquineStanceSupport(
  anchors: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
  >,
): Record<AutoMovieArchetypeQuadrupedBody.Limb, EquineBodyPoseLimb> {
  function one(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): IEquineBodyPosePlaced {
    return {
      kind: "placed",
      anchor: anchors[limb],
      fold: 0,
    };
  }
  return {
    leftFore: one("leftFore"),
    rightFore: one("rightFore"),
    leftHind: one("leftHind"),
    rightHind: one("rightHind"),
  };
}
