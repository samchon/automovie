import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

/** A preparation owns one rig and one optional base demand. Each attachment
 * adds a fixed FK demand on first use. Never retain a sampled pose or frame. */
export function prepareHumanAttachmentBones(
  body: IAutoMovieMotionHumanBody,
  base: readonly AutoMovieHumanoidBone[] = [],
): (
  pose: IAutoMoviePose,
  on: AutoMovieHumanoidBone | undefined,
) => IAutoMovieResolvedBones {
  type IRig = IAutoMovieSkeletonPoseResolution.IRig;
  type IDemand = IAutoMovieSkeletonPoseResolution.IBoneDemand;
  let owner: IRig | undefined;
  let factory: IRig["prepareBones"] | undefined;
  let demands: Map<AutoMovieHumanoidBone | undefined, IDemand> | undefined;
  return (
    pose: IAutoMoviePose,
    on: AutoMovieHumanoidBone | undefined,
  ): IAutoMovieResolvedBones => {
    const rig: IRig = body.poseResolution;
    const bind: IRig["prepareBones"] = rig.prepareBones;
    if (demands === undefined || owner !== rig || factory !== bind) {
      demands = new Map<AutoMovieHumanoidBone | undefined, IDemand>();
      owner = rig;
      factory = bind;
    }
    let demand: IDemand | undefined = demands.get(on);
    if (demand === undefined) {
      demand = bind.call(rig, on === undefined ? base : [...base, on]);
      demands.set(on, demand);
    }
    return demand.map(pose);
  };
}
