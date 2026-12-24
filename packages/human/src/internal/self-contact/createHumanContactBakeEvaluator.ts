import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometrySkinning,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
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
import { prepareHumanKneeFold } from "./prepareHumanKneeFold";

/**
 * Prepare a stateful contact-bake evaluator over one immutable bake
 * context, sharing one `IRegionIndex` and one set of corrective offsets, and
 * lazily instantiating each joint's projector (and its pose-invariant
 * rest-query cache) on first demand.
 */
export function createHumanContactBakeEvaluator(
  context: IHumanContactBakeContext,
  onBindJob?: (bone: AutoMovieHumanoidBone) => void,
): (jobIndex: number, angle: number) => IHumanContactSampleResult {
  const helpers: readonly IAutoMovieHelperBone[] =
    context.skeleton.helpers ?? [];
  const follow: ReturnType<
    typeof Rig.prepareResolveHelperFollow
  > = Rig.prepareResolveHelperFollow(
    context.skeleton,
    context.jointAxes,
    context.restFrames,
  );
  const resolve: ReturnType<
    typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose
  > = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    context.skeleton,
    context.jointAxes,
    context.restFrames,
  );
  const contactIndex: AutoMovieGeometryImplicitSkinning.IRegionIndex =
    AutoMovieGeometryImplicitSkinning.prepareRegionIndex({
      regions: context.regions,
      restPositions: context.positions,
      vertexRegions: context.vertexRegions,
      indices: context.indices,
      restNormals: context.normals,
    });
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
  // Preparing the offsets reads the whole mesh, and every joint has the same.
  let offsets: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined;
  const projectors: (
    | AutoMovieGeometryImplicitSkinning.IProjectMeshContact
    | undefined
  )[] = new Array<
    AutoMovieGeometryImplicitSkinning.IProjectMeshContact | undefined
  >(context.jobs.length).fill(undefined);

  function projectorOf(
    jobIndex: number,
  ): AutoMovieGeometryImplicitSkinning.IProjectMeshContact {
    let projector:
      | AutoMovieGeometryImplicitSkinning.IProjectMeshContact
      | undefined = projectors[jobIndex];
    if (projector === undefined) {
      const job: IHumanContactBakeJob = context.jobs[jobIndex]!;
      onBindJob?.(job.bone);
      projector = AutoMovieGeometryImplicitSkinning.prepareMeshContact(
        {
          ...baseMesh,
          contact: {
            ...baseContact,
            pairs: job.pairs as [number, number][],
          },
        },
        context.restBones,
        helpers,
        // Baking poses are pure joint flexions with zero driven morph weights,
        // so pieces need no morph-target scatter.
        { index: contactIndex, skipTargets: true },
      ).instantiate();
      projectors[jobIndex] = projector;
    }
    return projector;
  }

  const folds = context.jobs.map((job) => prepareHumanKneeFold(context, job));
  return (jobIndex: number, angle: number): IHumanContactSampleResult => {
    const job: IHumanContactBakeJob = context.jobs[jobIndex]!;
    const project: AutoMovieGeometryImplicitSkinning.IProjectMeshContact =
      projectorOf(jobIndex);
    const placed: IAutoMoviePose = follow({
      skeleton: context.skeleton.id,
      root: null,
      joints: [
        { bone: job.bone, flexion: angle, abduction: null, twist: null },
      ],
    });
    const posed: readonly IAutoMovieResolvedBone[] = resolve(placed);
    const corrected: Float64Array | undefined =
      context.skin.correctives === undefined
        ? undefined
        : (offsets ??= AutoMovieGeometrySkinning.prepareSkinOffsets(baseMesh, context.restBones, helpers))(
            posed,
            placed.helpers,
          );
    const { vertices, positions } = project(
      posed,
      undefined,
      placed.helpers,
      undefined,
      undefined,
      corrected,
      folds[jobIndex]?.(angle),
    );
    return { vertices, shifts: positions };
  };
}
