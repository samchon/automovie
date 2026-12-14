import type {
  AutoMovieJointTwistPlacement,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

export function alternateRigJointAngles(
  rig: IAutoMovieResolvedJointAngles,
  placement: AutoMovieJointTwistPlacement | undefined,
  handed: 1 | -1,
): IAutoMovieResolvedJointAngles {
  return {
    flexion: placement === "distal" ? 180 - rig.flexion : rig.flexion + 180,
    abduction:
      placement === "distal" ? rig.abduction + 180 : 180 - rig.abduction,
    twist: rig.twist + 180 * handed,
  };
}
