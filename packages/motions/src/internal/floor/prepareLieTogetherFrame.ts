import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/**
 * Prepare the partner's carrying bone's frame at a time: the sternum region's
 * bone, which breathes and turns with the trunk.
 */
export function prepareLieTogetherFrame(
  partner: IAutoMovieMotionHumanPerformerReader,
): (t: number) => IAutoMovieMotionHumanCarryHumanPosture.IFrame {
  const carrier: AutoMovieHumanoidBone =
    partner.body.surfaces.regions.sternum.bone;
  const bones: ReturnType<IAutoMovieMotionHumanPerformerReader["prepareBones"]> =
    partner.prepareBones([carrier]);
  const index: number = AutoMovieEngineBoneIndex[carrier];
  return (t: number): IAutoMovieMotionHumanCarryHumanPosture.IFrame => {
    const bone: IAutoMovieResolvedBone = bones(t)[index]!;
    return { position: bone.worldPosition, rotation: bone.worldRotation };
  };
}
