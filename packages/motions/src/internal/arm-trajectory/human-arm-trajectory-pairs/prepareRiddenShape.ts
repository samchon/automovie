import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmJacobian,
} from "@automovie/interface";

import {
  prepareBoundedHumanArmShape,
  prepareHumanArmColliderPose,
} from "../../arm-shape/HumanArmShapes";

/** The touched index follows the flattened collider order, including empty parts. */
export function prepareRiddenShape(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  index: number,
): ((
  placed: IAutoMovieMotionHumanArmJacobian.IChain,
) => IAutoMovieMotionHumanArmGeometry.IShape) | undefined {
  for (const collider of frame.colliders) {
    if (index < collider.shapes.length) {
      const pose: ReturnType<typeof prepareHumanArmColliderPose> = prepareHumanArmColliderPose(
        collider,
      );
      const bound: ReturnType<typeof prepareBoundedHumanArmShape> =
        prepareBoundedHumanArmShape(
          collider.bone,
          collider.part,
          collider.shapes[index]!,
        );
      return (
        placed: IAutoMovieMotionHumanArmJacobian.IChain,
      ): IAutoMovieMotionHumanArmGeometry.IShape =>
        bound(pose(placed));
    }
    index -= collider.shapes.length;
  }
  return undefined;
}
