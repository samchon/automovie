import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import * as EquineBodyPose from "../../equine-body-placement/EquineBodyPose";

/**
 * Four hooves on their anchors at zero fold.
 * Parameter anchors: Each hoof's terminal endpoint, base model space.
 * Returns: The four placed limbs.
 */
export function placed(
  anchors: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
  >,
): Record<AutoMovieArchetypeQuadrupedBody.Limb, EquineBodyPose.Limb> {
  function one(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): EquineBodyPose.IPlaced {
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
