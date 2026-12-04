import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * The elbow's bend hint for a free reach to a wrist: the elbow circle's
 * middle moved along the natural pole (Kim, Li, Milutinović and Rosen 2012,
 * Eq. 13-15; `AutoMovieEngineHingedArmSwivel.natural`), from the shoulder and
 * the head as the body is entered; null where that pole is undefined, as with
 * the wrist on the line from the head through the shoulder, where the act
 * declares its own pole (fitting.md, "Swivel").
 */
export function prepareHumanNaturalBend(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (wrist: IAutoMovieVector3) => IAutoMovieVector3 | null {
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(
    context.entry.pose,
  );
  const root: IAutoMovieVector3 =
    bones[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm
    ]!.worldPosition;
  const head: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.head]!.worldPosition;
  return (wrist: IAutoMovieVector3): IAutoMovieVector3 | null => {
    const pole: IAutoMovieVector3 | null =
      AutoMovieEngineHingedArmSwivel.natural(root, wrist, head);
    return pole === null
      ? null
      : AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.prepareLerp(root, wrist)(0.5),
          pole,
        );
  };
}
