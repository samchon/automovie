import {
  AutoMovieCoreImplicitSkinning,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHelperBone,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";

/**
 * Prepare a stateful per-thread contact-bake evaluator over one immutable bake
 * context, sharing one `IRegionIndex` and lazily instantiating each joint's
 * projector (and its pose-invariant rest-query cache) on first demand.
 *
 * Both synchronous in-process preparation and each Node `worker_threads`
 * worker evaluate samples through this single owner, keeping every
 * floating-point operation bit-identical regardless of thread count.
 */
export function createHumanContactBakeEvaluator(
  context: IHumanContactBakeContext,
  onBindJob?: (bone: AutoMovieHumanoidBone) => void,
): (jobIndex: number, angle: number) => IHumanContactSampleResult {
  const helpers: readonly IAutoMovieHelperBone[] =
    context.skeleton.helpers ?? [];
  const follow: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveHelperFollow
  > = AutoMovieCoreKinematics.prepareResolveHelperFollow(
    context.skeleton,
    context.jointAxes,
    context.restFrames,
  );
  const resolve: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolvePose
  > = AutoMovieCoreKinematics.prepareResolvePose(
    context.skeleton,
    context.jointAxes,
    context.restFrames,
  );
  const contactIndex: AutoMovieCoreImplicitSkinning.IRegionIndex =
    AutoMovieCoreImplicitSkinning.prepareRegionIndex({
      regions: context.regions,
      restPositions: context.positions,
      vertexRegions: context.vertexRegions,
      indices: context.indices,
      restNormals: context.normals,
    });
  // `prepareMeshContact` and `prepareSkinEvaluation` index these buffers purely
  // as `ArrayLike<number>`. Presenting SharedArrayBuffer-backed typed views
  // through the mesh contract avoids duplicating hundreds of megabytes per
  // worker thread while reading identical IEEE-754 values.
  const baseMesh: IAutoMovieMesh = {
    positions: context.positions as unknown as number[],
    normals: context.normals as unknown as number[] | null,
    indices: context.indices as unknown as number[] | null,
    uvs: null,
    skin: context.skin,
  };
  const baseContact: Omit<IAutoMovieMeshContact, "pairs"> = {
    regions: context.regions as IAutoMovieMeshContact["regions"],
    carriers: context.carriers as IAutoMovieMeshContact["carriers"],
    vertexRegions: context.vertexRegions as IAutoMovieMeshContact["vertexRegions"],
    clearance: context.clearance,
  };
  const projectors: (
    | AutoMovieCoreImplicitSkinning.IProjectMeshContact
    | undefined
  )[] = new Array<
    AutoMovieCoreImplicitSkinning.IProjectMeshContact | undefined
  >(context.jobs.length).fill(undefined);

  function projectorOf(
    jobIndex: number,
  ): AutoMovieCoreImplicitSkinning.IProjectMeshContact {
    let projector:
      | AutoMovieCoreImplicitSkinning.IProjectMeshContact
      | undefined = projectors[jobIndex];
    if (projector === undefined) {
      const job: IHumanContactBakeJob = context.jobs[jobIndex]!;
      onBindJob?.(job.bone);
      projector = AutoMovieCoreImplicitSkinning.prepareMeshContact(
        {
          ...baseMesh,
          contact: {
            ...baseContact,
            pairs: job.pairs as [number, number][],
          },
        },
        context.restBones,
        helpers,
        context.jointAxes,
        // Baking poses are pure joint flexions with zero driven morph weights,
        // so pieces need no morph-target scatter.
        { index: contactIndex, skipTargets: true },
      ).instantiate();
      projectors[jobIndex] = projector;
    }
    return projector;
  }

  return (jobIndex: number, angle: number): IHumanContactSampleResult => {
    const job: IHumanContactBakeJob = context.jobs[jobIndex]!;
    const project: AutoMovieCoreImplicitSkinning.IProjectMeshContact =
      projectorOf(jobIndex);
    const placed: IAutoMoviePose = follow({
      skeleton: context.skeleton.id,
      root: null,
      joints: [
        { bone: job.bone, flexion: angle, abduction: null, twist: null },
      ],
    });
    const posed: readonly IAutoMovieResolvedBone[] = resolve(placed);
    const { vertices, positions } = project(posed, undefined, placed.helpers);
    return { vertices, shifts: positions };
  };
}
