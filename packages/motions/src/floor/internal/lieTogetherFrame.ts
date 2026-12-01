import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Prepare the partner's carrying bone's frame at a time: the sternum region's
 * bone, which breathes and turns with the trunk.
 */
export function prepareLieTogetherFrame(
  partner: IAutoMovieMotionHumanPerformerReader,
): (t: number) => IAutoMovieMotionHumanCarryHumanPosture.IFrame {
  const carrier: AutoMovieHumanoidBone =
    partner.body.surfaces.regions.sternum.bone;
  return (t: number): IAutoMovieMotionHumanCarryHumanPosture.IFrame => {
    const bone: IAutoMovieResolvedBone = partner.bones(t, [carrier])[
      AutoMovieEngineBoneIndex[carrier]
    ]!;
    return { position: bone.worldPosition, rotation: bone.worldRotation };
  };
}
