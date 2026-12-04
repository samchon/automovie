import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanGripFrame } from "../../internal/object-grips/prepareHumanGripFrame";

/** Convert a wrist-local displacement to the grip frame used in playback. */
export function prepareHumanWristAttachment(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => IAutoMovieMotionHumanCustody.IWristAttachment {
  const hand: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const grip: ReturnType<typeof prepareHumanGripFrame> = prepareHumanGripFrame(
    body,
    { side },
  );
  return (bones: IAutoMovieResolvedBones): IAutoMovieMotionHumanCustody.IWristAttachment => {
    const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      bones[hand]!,
    );
    const wristFromSocket: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(wrist)(
      grip(bones),
    );
    const toSocket: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> =
      AutoMovieEngineRigidTransform.prepareCompose(
        AutoMovieEngineRigidTransform.inverse(wristFromSocket),
      );
    return {
      wrist,
      displacement: (wristLocal: IAutoMovieRigidTransform): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.prepareCompose(toSocket(wristLocal))(
          wristFromSocket,
        ),
    };
  };
}
