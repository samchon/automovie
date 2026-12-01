import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePoseResolution,
  IAutoMoviePreparedChainPlant,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";
import { prepareChainFit } from "./prepareChainFit";
import { prepareChainFitReaders } from "./prepareChainFitReaders";

/*
 * Prepare one source request for a synchronous operation that varies only its
 * target, such as contact re-aim. The source owns its cold/near mode; neither
 * the previous target nor its answer becomes a new seed. A supplied authored
 * reader must include the source effector frame under this exact
 * rig/pose/clinical mapping and admit every authored joint in order; extra
 * frames may serve the caller. An optional resolution reader belongs to the
 * same synchronous operation and shares exact computation across its source,
 * zeroed and reference FK. A supplied poseResolution must snapshot this exact
 * source rig, topology and clinical tables; it enables requested-ancestor FK
 * with fresh outputs. Omission preserves the raw full-FK admission path. An
 * optional plant places the chain from its rig constants (`placeChainPlant`);
 * such a chain carries its rig-only readers, built for these same clinical
 * tables, and the workspace reads through them.
 *
 * The workspace holds only what no target changes: the rigid frames, domains,
 * bases, clamps, projector coefficients, source/reference FK and angle maps.
 * Each target runs its own complete solve (`solveChainFit`,
 * `solveChainContinuation`), which the caller that has the target asks for.
 */
export function prepareChainFitWorkspace(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  readAuthored?: () => ReadonlyMap<
    AutoMovieHumanoidBone,
    IAutoMovieResolvedBone
  >,
  resolution: IAutoMoviePoseResolution = AutoMovieEngineKinematics.preparePoseResolution(),
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
  plant?: () => IAutoMoviePreparedChainPlant | null,
): AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace {
  return prepareChainFitReaders(
    prepareChainFit(
      source,
      readAuthored,
      resolution,
      poseResolution,
      undefined,
      plant,
    ),
    resolution,
    poseResolution,
  );
}
