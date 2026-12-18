import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IWristAttachment } from "./IWristAttachment";
import { prepareGripFrame as prepareHumanGripFrame } from "../motion-compiler/grip/prepareGripFrame";

/** Convert a wrist-local displacement to the grip frame used in playback. */
export function prepareHumanWristAttachment(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  bones: IAutoMovieResolvedBones,
) => IWristAttachment {
  const hand: number = AutoMovieCoreBoneIndex[`${side}Hand`];
  const grip: ReturnType<typeof prepareHumanGripFrame> = prepareHumanGripFrame(
    body,
    { side },
  );
  return (
    bones: IAutoMovieResolvedBones,
  ): IWristAttachment => {
    const wrist: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.bone(
      bones[hand]!,
    );
    const wristFromSocket: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareRelative(wrist)(
      grip(bones),
    );
    const toSocket: ReturnType<typeof AutoMovieCoreRigidTransform.prepareCompose> =
      AutoMovieCoreRigidTransform.prepareCompose(
        AutoMovieCoreRigidTransform.inverse(wristFromSocket),
      );
    return {
      wrist,
      displacement: (
        wristLocal: IAutoMovieRigidTransform,
      ): IAutoMovieRigidTransform =>
        AutoMovieCoreRigidTransform.prepareCompose(toSocket(wristLocal))(
          wristFromSocket,
        ),
    };
  };
}
