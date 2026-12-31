import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigJointMotion,
  IAutoMovieRigRange,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { isMirroredSkinWeights } from "../body-correctives/isMirroredSkinWeights";
import { isSagittalMirrorQuat } from "../body-correctives/isSagittalMirrorQuat";
import { isSagittalMirrorVec } from "../body-correctives/isSagittalMirrorVec";
import { mirrorBoneName } from "../body-correctives/mirrorBoneName";
import { prepareMirroredCouplings } from "../body-correctives/prepareMirroredCouplings";
import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import { skinShapeSteps } from "../skin-rig/archive/skinShapeSteps";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { listLinkParents } from "../skin-rig/listLinkParents";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { HUMAN_CONTACT_WORK } from "./HUMAN_CONTACT_WORK";
import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";
import type { IHumanContactFieldTask } from "./IHumanContactFieldTask";
import type { IHumanContactMiss } from "./IHumanContactMiss";
import type { IHumanContactSampleRequest } from "./IHumanContactSampleRequest";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";
import type { IHumanImplicitContact } from "./IHumanImplicitContact";
import type { IHumanWorkDivision } from "./IHumanWorkDivision";
import { carryHumanLinks } from "./carryHumanLinks";
import { humanContactClearance } from "./humanContactClearance";
import { readHumanSelfContactRegions } from "./readHumanSelfContactRegions";

/**
 * Prepare the skin's implicit contact (Vaillant et al. 2013): one field per
 * region a contact pair names, the single-joint contacts baked as sparse
 * in-between targets driven by their joint's flexion, and the multi-joint
 * contacts left to `IAutoMovieMesh.contact`, resolved per pose.
 *
 * A body vertex belongs to the region of the link its largest weight binds. A
 * link without a bone of its own counts for the one that carries it
 * (`carryHumanLinks`), and the mouth's lining belongs to none.
 *
 * Own: the rig gives the pairs (`declarePairs`). A hinge folds its two
 * regions together by one angle, so their contact is baked over that angle. It
 * needs no field: both limbs lie flat on the plane that halves the angle
 * (`createHumanContactBakeEvaluator`).
 * Every other contact depends on more than one angle and is resolved per pose.
 * For each direction of flexion, compare the interpolated correction with the
 * sampled corrections and the onset estimate. The limit is half the clearance.
 * No speed bound is known for the full correction, so the error at other angles
 * remains unknown.
 *
 * @param input.mesh The body mesh, skinned, with its rest normals and the
 *   targets preparation gave it so far.
 * @param input.rig The rig that the skin follows. Its joints say how far each
 *   link bends.
 * @param input.accuracy Greatest error of a point of the drawn skin that is allowed, metres.
 * @param input.divide Do the fields and the samples in several threads. The
 *   result is the same.
 * @param input.onProgress Reports entry to region selection, field fitting,
 *   each joint's binding and baking, then selection of dynamic pairs.
 * @returns The contact to store on the mesh, null when no pair has fields,
 *   and the baked targets to append to the mesh's. `missed` lists spans with no interior
 *   sample or a sampled or estimated error above half the clearance at the sample limit.
 */
export function prepareHumanImplicitContact(input: {
  mesh: IAutoMovieMesh;
  rig: IAutoMovieSkinRig;
  coordinates: ArrayLike<number>;
  owners: readonly string[];
  lining: ReadonlySet<string>;
  accuracy: number;
  partners?: Int32Array;
  divide?: IHumanWorkDivision;
  onProgress?: (part: string) => void;
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
}): IHumanImplicitContact {
  const { mesh, rig } = input;
  const clearance: number = humanContactClearance(input.accuracy);
  const leastShift: number = leastHumanShift(input.accuracy);
  const skin: IAutoMovieMeshSkin | null = mesh.skin;
  if (skin === null || mesh.normals === null)
    throw new Error("Implicit contact needs a skinned mesh with normals.");
  input.onProgress?.("regions");
  // A mesh without indices lists its triangles as consecutive vertex triples.
  const triangles: ArrayLike<number> =
    mesh.indices ??
    Int32Array.from(
      { length: mesh.positions.length / 3 },
      (_, v: number): number => v,
    );
  const positionsF64: Float64Array = Float64Array.from(mesh.positions);
  // The fields need the surface's own normals. The mesh's normals weight each
  // triangle by its area, so they turn with the diagonal that splits a flat
  // face. A corner's angle is the same under every split (Thurmer and Wuthrich
  // 1998, "Computing vertex normals from polygonal facets").
  const normals: Float64Array = AutoMovieGeometryMeshInspectionOperations.computeAngleWeightedVertexNormals({
    vertices: positionsF64,
    triangles: Uint32Array.from(triangles),
  }).normals;
  const parents: ReadonlyMap<string, string | null> = listLinkParents(rig.rig);
  const bends: ReadonlyMap<string, IBend> = new Map(
    (rig.rig.joints ?? []).map(({ child, motion }) => [child, bendOf(motion)]),
  );
  // Each vertex's region.
  const measured: ReturnType<typeof readHumanSelfContactRegions> =
    readHumanSelfContactRegions({
      skin,
      carriers: carryHumanLinks(parents),
      owners: input.owners,
      coordinates: input.coordinates,
      lining: input.lining,
      parts: [],
    });
  const held: Uint8Array = new Uint8Array(measured.regions.length);
  for (const region of measured.vertexRegions) held[region] = 1;
  const declared = declarePairs(
    parents,
    bends,
    new Set(measured.regions.filter((_, i: number): boolean => held[i] === 1)),
  );
  const names: string[] = [];
  const numbers: Map<string, number> = new Map();
  for (const pair of [
    ...declared.baked.map(({ pair }) => pair),
    ...declared.resolved,
  ])
    for (const bone of pair)
      if (!numbers.has(bone)) {
        numbers.set(bone, names.length);
        names.push(bone);
      }
  const branches = new Map<string, string[]>();
  for (const [child, carrier] of parents) {
    if (carrier === null || !numbers.has(child)) continue;
    const branch = branches.get(carrier);
    if (branch) branch.push(child);
    else branches.set(carrier, [child]);
  }
  const regionIndices: Int32Array = new Int32Array(measured.regions.length);
  for (let i: number = 0; i < measured.regions.length; ++i)
    regionIndices[i] = numbers.get(measured.regions[i]!) ?? -1;
  const vertexCount: number = measured.vertexRegions.length;
  const vertexRegions: Int32Array = new Int32Array(vertexCount);
  const memberCounts: Int32Array = new Int32Array(names.length);
  for (let v: number = 0; v < vertexCount; ++v) {
    const r: number = regionIndices[measured.vertexRegions[v]!]!;
    vertexRegions[v] = r;
    if (r >= 0) memberCounts[r] = memberCounts[r]! + 1;
  }

  const p: ArrayLike<number> = mesh.positions;
  // Each region's field task is pure and independent of all other regions.
  input.onProgress?.("fields");
  const members: Int32Array[] = new Array<Int32Array>(names.length);
  const memberCursors: Int32Array = new Int32Array(names.length);
  for (let r: number = 0; r < names.length; ++r)
    members[r] = new Int32Array(memberCounts[r]!);
  for (let v: number = 0; v < vertexCount; ++v) {
    const r: number = vertexRegions[v]!;
    if (r >= 0) {
      const at: number = memberCursors[r]!;
      members[r]![at] = v;
      memberCursors[r] = at + 1;
    }
  }
  const { poser, rest, place }: IHumanSkinPoser = prepareHumanSkinPoser(rig);
  const restByBone: Map<string, IAutoMovieResolvedBone> =
    new Map(
      rest.map(
        (
          b: IAutoMovieResolvedBone,
        ): [string, IAutoMovieResolvedBone] => [
          b.bone,
          b,
        ],
      ),
    );
  const restOf = (bone: string): IAutoMovieResolvedBone =>
    restByBone.get(bone)!;
  const partners: Int32Array | undefined =
    input.partners !== undefined && input.partners.length === vertexCount
      ? input.partners
      : undefined;
  const mirroredRegionMembers = (r: number, mirrorR: number): boolean => {
    if (partners === undefined) return false;
    const verts: Int32Array = members[r]!;
    if (verts.length !== members[mirrorR]!.length) return false;
    for (let i: number = 0; i < verts.length; ++i) {
      const v: number = verts[i]!;
      const w: number = partners[v]!;
      if (w < 0 || partners[w] !== v || vertexRegions[w] !== mirrorR)
        return false;
      const vi: number = 3 * v;
      const wi: number = 3 * w;
      if (
        Math.abs(p[vi]! - p[wi]!) > 1e-6 ||
        Math.abs(p[vi + 1]! - p[wi + 1]!) > 1e-6 ||
        Math.abs(p[vi + 2]! + p[wi + 2]!) > 1e-6
      )
        return false;
    }
    return true;
  };
  const mirroredRegionNormals = (r: number): boolean => {
    if (partners === undefined) return false;
    const verts: Int32Array = members[r]!;
    for (let i: number = 0; i < verts.length; ++i) {
      const v: number = verts[i]!;
      const w: number = partners[v]!;
      if (w < 0) return false;
      const vi: number = 3 * v;
      const wi: number = 3 * w;
      if (
        Math.abs(normals[vi]! - normals[wi]!) > 1e-5 ||
        Math.abs(normals[vi + 1]! - normals[wi + 1]!) > 1e-5 ||
        Math.abs(normals[vi + 2]! + normals[wi + 2]!) > 1e-5
      )
        return false;
    }
    return true;
  };
  // A hinge presses its limbs flat without a field.
  const resolvedNames: ReadonlySet<string> = new Set(declared.resolved.flat());
  const fieldTaskByRegion: Map<number, IHumanContactFieldTask> = new Map();
  const mirroredFields: Map<number, number> = new Map();
  const fieldTasks: IHumanContactFieldTask[] = names.flatMap(
    (bone: string, r: number): IHumanContactFieldTask[] => {
      if (!resolvedNames.has(bone)) return [];
      const regionVertices: Int32Array = members[r]!;
      const { segment, joined } = carrierSegment(bone, regionVertices);
      const task: IHumanContactFieldTask = {
        region: r,
        vertices: regionVertices,
        segment,
        joined,
        samples: Math.min(
          CENTRES,
          Math.max(MIN_CENTRES, Math.ceil(1.8 * Math.sqrt(regionVertices.length))),
        ),
      };
      if (partners !== undefined) {
        const mirrorName: string | undefined = mirrorBoneName(bone);
        const mirrorR: number | undefined =
          mirrorName === undefined ? undefined : numbers.get(mirrorName);
        const priorTask: IHumanContactFieldTask | undefined =
          mirrorR === undefined ? undefined : fieldTaskByRegion.get(mirrorR);
        if (
          priorTask !== undefined &&
          mirrorR !== undefined &&
          joined[0] === priorTask.joined[0] &&
          joined[1] === priorTask.joined[1] &&
          mirroredSegments(segment, priorTask.segment) &&
          mirroredRegionMembers(r, mirrorR) &&
          mirroredRegionNormals(r)
        ) {
          mirroredFields.set(r, mirrorR);
          return [];
        }
      }
      fieldTaskByRegion.set(r, task);
      return [task];
    },
  );

  const fields: (IAutoMovieImplicitRegion | null)[] = names.map(() => null);
  const tFields: number = input.onSubStage === undefined ? 0 : performance.now();
  if (fieldTasks.length > 0) {
    work("contactField", {
      positions: positionsF64,
      normals,
    })(fieldTasks).forEach((
      field: IAutoMovieImplicitRegion | null,
      i: number,
    ): void => {
      fields[fieldTasks[i]!.region] = field;
    });
  }
  const fieldsMs: number =
    input.onSubStage === undefined ? 0 : performance.now() - tFields;
  for (const [r, mirrorR] of mirroredFields) {
    const source: IAutoMovieImplicitRegion | null = fields[mirrorR]!;
    fields[r] = source === null ? null : reflectImplicitRegion(source);
  }
  const fitted = (
    pair: readonly [string, string],
  ): boolean =>
    fields[numbers.get(pair[0])!] !== null &&
    fields[numbers.get(pair[1])!] !== null;
  const indexPair = (
    pair: readonly [string, string],
  ): [number, number] => [numbers.get(pair[0])!, numbers.get(pair[1])!];

  // Regions without a field resolve nothing; a placeholder keeps the indices.
  const regions: IAutoMovieImplicitRegion[] = fields.map(
    (field: IAutoMovieImplicitRegion | null): IAutoMovieImplicitRegion =>
      field ?? {
        centres: [],
        alphas: [],
        betas: [],
        radius: 0,
        bounds: [0, 0, 0, 0, 0, 0],
      },
  );
  const finalVertexRegions: number[] | Int8Array =
    names.length <= 127
      ? new Int8Array(vertexCount)
      : new Array<number>(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const r: number = vertexRegions[v]!;
    finalVertexRegions[v] = r >= 0 && fields[r] !== null ? r : -1;
  }
  const base: Omit<IAutoMovieMeshContact, "pairs"> = {
    regions,
    carriers: names,
    vertexRegions: finalVertexRegions,
    clearance,
  };

  const targets: IAutoMovieMeshMorphTarget[] = [];
  type IBakedSample = AutoMovieGeometryImplicitSkinning.IInBetweenSample;
  const jobs: IHumanContactBakeJob[] = [];
  for (const { bone, pair } of declared.baked) {
    const { least, most }: IBend = bends.get(bone)!;
    const still: number = poser.valueOf({ of: bone, axis: "flexion" })!(
      poser.rest,
    )!;
    // Each side starts at the rest pose, which therefore is a knot of both.
    for (
      const [bend, range] of
      [[-least, [least, still]], [most, [still, most]]] as const
    )
      if (bend > FOLD && range[0] < range[1])
        jobs.push({ bone, pair: indexPair(pair), rest: still, range });
  }

  // Identify right-side hinges that are exact sagittal mirrors of an earlier
  // active hinge so their baked targets reflect directly without re-sampling.
  const mirroredJobs: Map<number, number> = new Map();
  const activeJobs: IHumanContactBakeJob[] = [];
  const activeToOriginal: number[] = [];
  let rejRange: number = 0;
  let rejLimits: number = 0;
  let rejPos: number = 0;
  let rejMembers: number = 0;
  let rejWeights: number = 0;
  let rejPose: number = 0;
  let rejFolds: number = 0;
  if (partners !== undefined && jobs.length > 1) {
    const pairedLimits = prepareMirroredCouplings(rig.rig.couplings ?? []);
    const allFolds = skin.correctives?.folds;
    const movingBones: Set<string> = new Set(jobs.map((job) => job.bone));
    const farthestChild = new Map<string, { way: number; position: IAutoMovieVector3 }>();
    for (const { bone: child, worldPosition: position } of rest) {
      const parent: string | null | undefined = parents.get(child);
      if (parent === undefined || parent === null || !movingBones.has(parent)) continue;
      const at: IAutoMovieVector3 = restOf(parent).worldPosition;
      const way: number = AutoMovieGeometrySolidVector.distance([position.x, position.y, position.z], [at.x, at.y, at.z]);
      if (way > (farthestChild.get(parent)?.way ?? 0))
        farthestChild.set(parent, { way, position });
    }
    const regionWeightsMirrored = new Map<number, boolean>();
    const checkRegionWeights = (r: number): boolean => {
      let ok: boolean | undefined = regionWeightsMirrored.get(r);
      if (ok === undefined) {
        ok = isMirroredSkinWeights(skin, partners, members[r]!);
        regionWeightsMirrored.set(r, ok);
      }
      return ok;
    };
    const jobKey = (bone: string, back: boolean): string =>
      `${bone}:${back ? "back" : "fwd"}`;
    const solvedByKey: Map<string, number> = new Map();
    const restIndexByName: Map<string, number> = new Map(
      rest.map(({ bone }, i): [string, number] => [bone, i]),
    );
    for (let j: number = 0; j < jobs.length; ++j) {
      const job: IHumanContactBakeJob = jobs[j]!;
      const back: boolean = job.range[1] === job.rest;
      const mirrorName: string | undefined = mirrorBoneName(job.bone);
      const priorIdx: number | undefined =
        mirrorName === undefined ? undefined : solvedByKey.get(jobKey(mirrorName, back));
      let reflectedFrom: number | undefined;
      if (priorIdx !== undefined) {
        const prior: IHumanContactBakeJob = jobs[priorIdx]!;
        const [turned, other] = job.pair;
        const [priorTurned, priorOther] = prior.pair;
        const otherName: string = names[other]!;
        const priorOtherName: string = names[priorOther]!;
        const turnedMirrors: boolean =
          (mirrorBoneName(names[turned]!) ?? names[turned]!) === names[priorTurned]!;
        const otherMirrors: boolean =
          (mirrorBoneName(otherName) ?? otherName) === priorOtherName;
        const endA = farthestChild.get(prior.bone)?.position;
        const endB = farthestChild.get(job.bone)?.position;
        const endsMirror: boolean =
          (endA === undefined && endB === undefined) ||
          (endA !== undefined && endB !== undefined && isSagittalMirrorVec(endA, endB));
        if (
          !turnedMirrors ||
          !otherMirrors ||
          !endsMirror ||
          Math.abs(job.rest - prior.rest) > 1e-6 ||
          Math.abs(job.range[0] - prior.range[0]) > 1e-6 ||
          Math.abs(job.range[1] - prior.range[1]) > 1e-6
        ) {
          ++rejRange;
        } else if (!pairedLimits(prior.bone, job.bone)) {
          ++rejLimits;
        } else if (
          !isSagittalMirrorVec(restOf(prior.bone).worldPosition, restOf(job.bone).worldPosition) ||
          !isSagittalMirrorVec(restOf(priorOtherName).worldPosition, restOf(otherName).worldPosition)
        ) {
          ++rejPos;
        } else if (
          !mirroredRegionMembers(turned, priorTurned) ||
          !mirroredRegionMembers(other, priorOther)
        ) {
          ++rejMembers;
        } else if (
          !checkRegionWeights(turned) ||
          !checkRegionWeights(other)
        ) {
          ++rejWeights;
        } else {
          // Verify actual posed mirror symmetry of relative bone turns at the
          // range midpoint and symmetry of only the corrective folds that can
          // activate when either side flexes.
          const mid: number = (job.range[0] + job.range[1]) / 2;
          const bonesA = place([{ coordinate: { of: prior.bone, axis: "flexion" }, value: mid }]).bones;
          const bonesB = place([{ coordinate: { of: job.bone, axis: "flexion" }, value: mid }]).bones;
          const movedBones: Set<string> | null = mirroredRelativePose(
            rest,
            restIndexByName,
            bonesA,
            bonesB,
            prior.bone,
            priorOtherName,
          );
          if (movedBones === null) {
            ++rejPose;
          } else if (
            allFolds !== undefined &&
            allFolds.length > 0 &&
            !mirroredCorrectiveFolds(
              allFolds.filter((fold) =>
                fold.swings.some((swing) =>
                  movedBones.has(swing.bone) || movedBones.has(swing.parent),
                ),
              ),
              restByBone,
            )
          ) {
            ++rejFolds;
          } else {
            reflectedFrom = priorIdx;
          }
        }
      }
      if (reflectedFrom !== undefined) {
        mirroredJobs.set(j, reflectedFrom);
      } else {
        solvedByKey.set(jobKey(job.bone, back), j);
        activeToOriginal.push(j);
        activeJobs.push(job);
      }
    }
  } else {
    for (let j: number = 0; j < jobs.length; ++j) {
      activeToOriginal.push(j);
      activeJobs.push(jobs[j]!);
    }
  }

  const bakeContext: IHumanContactBakeContext = {
    positions: mesh.positions,
    normals: mesh.normals,
    indices: mesh.indices,
    skin,
    carriers: names,
    vertexRegions,
    clearance,
    rig,
    jobs: activeJobs,
  };

  const tolerance: number = clearance / 2;
  // A step asks for every joint at once, so it holds enough for each thread.
  for (const { bone } of jobs) {
    input.onProgress?.(`bind.${bone}`);
    input.onProgress?.(`bake.${bone}`);
  }
  const tBake: number = input.onSubStage === undefined ? 0 : performance.now();
  const keptByActive: IBakedSample[][] = activeJobs.length === 0
    ? []
    : (() => {
        const evaluate: (
          requests: readonly IHumanContactSampleRequest[],
        ) => IHumanContactSampleResult[] = work("contactSample", bakeContext);
        return AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch(
          activeJobs.map((
            { range: [from, to] }: IHumanContactBakeJob,
          ): AutoMovieGeometryImplicitSkinning.IInBetweenSpec => ({
            from,
            to,
            tolerance,
            limit: SAMPLES,
          })),
          (requests): IHumanContactSampleResult[] =>
            evaluate(
              requests.map(({ specIndex, angle }): IHumanContactSampleRequest => ({
                job: specIndex,
                angle,
              })),
            ),
        );
      })();
  if (input.onSubStage !== undefined) {
    input.onSubStage({
      stage: "contact",
      subStage: "fields",
      milliseconds: fieldsMs,
      counts: {
        regions: names.length,
        fieldTasks: fieldTasks.length,
        mirroredFields: mirroredFields.size,
      },
    });
    input.onSubStage({
      stage: "contact",
      subStage: "bake",
      milliseconds: performance.now() - tBake,
      counts: {
        jobs: jobs.length,
        activeJobs: activeJobs.length,
        mirroredJobs: mirroredJobs.size,
        rejRange,
        rejLimits,
        rejPos,
        rejMembers,
        rejWeights,
        rejPose,
        rejFolds,
      },
    });
  }
  const keptByJob: IBakedSample[][] = new Array<IBakedSample[]>(jobs.length);
  for (let a: number = 0; a < activeToOriginal.length; ++a)
    keptByJob[activeToOriginal[a]!] = keptByActive[a]!;
  if (partners !== undefined) {
    for (const [j, priorIdx] of mirroredJobs)
      keptByJob[j] = keptByJob[priorIdx]!.map(
        (sample): IBakedSample => reflectBakedSample(sample, partners),
      );
  }

  // A knot that moves nothing makes no target, but the span after it can still be off.
  const missed: IHumanContactMiss[] = jobs.flatMap(({ bone }, index): IHumanContactMiss[] => {
    const kept: IBakedSample[] = keptByJob[index]!;
    return kept.flatMap((sample, k): IHumanContactMiss[] =>
      sample.missed === undefined
        ? []
        : [{ bone, from: sample.angle, to: kept[k + 1]!.angle, distance: sample.missed, tolerance }],
    );
  });

  // A shift counts by the whole steps in which the skin stores it.
  const steps: number = skinShapeSteps("positions");
  const stored = (shift: number): number => Math.round(shift * steps) / steps;
  jobs.forEach((job: IHumanContactBakeJob, index: number): void => {
    const kept: IBakedSample[] = keptByJob[index]!;
    kept.forEach((sample, k: number): void => {
      // Keep the original knots, including a neighbour that drops out entirely.
      const indices: number[] = [];
      const positions: number[] = [];
      for (let i: number = 0; i < sample.vertices.length; ++i) {
        const x: number = sample.shifts[3 * i]!;
        const y: number = sample.shifts[3 * i + 1]!;
        const z: number = sample.shifts[3 * i + 2]!;
        if (
          AutoMovieGeometryMath.hypot(stored(x), stored(y), stored(z)) <= leastShift
        )
          continue;
        indices.push(sample.vertices[i]!);
        positions.push(x, y, z);
      }
      if (indices.length === 0) return;
      const points = [
        ...(k > 0 ? [{ source: kept[k - 1]!.angle, output: 0 }] : []),
        { source: sample.angle, output: 1 },
        ...(k + 1 < kept.length
          ? [{ source: kept[k + 1]!.angle, output: 0 }]
          : []),
      ];
      targets.push({
        name: `contact.${job.bone}.${job.range[1] === job.rest ? "back" : ""}${k}`,
        indices,
        positions,
        normals: null,
        weight: { factors: [{ coordinate: { of: job.bone, axis: "flexion" }, curve: { points } }] },
      });
    });
  });

  input.onProgress?.("pairs");
  const resolved: [number, number][] = declared.resolved
    .filter(fitted)
    .map(indexPair);
  return {
    contact: resolved.length === 0 ? null : { ...base, pairs: resolved },
    targets,
    ...(missed.length > 0 && { missed }),
  };

  /** Join one kind of work, in several threads where the caller gives them. */
  function work<K extends keyof typeof HUMAN_CONTACT_WORK>(
    kind: K,
    shared: Parameters<(typeof HUMAN_CONTACT_WORK)[K]>[0],
  ): (
    items: readonly Parameters<ReturnType<(typeof HUMAN_CONTACT_WORK)[K]>>[0][],
  ) => ReturnType<ReturnType<(typeof HUMAN_CONTACT_WORK)[K]>>[] {
    type IItem = Parameters<ReturnType<(typeof HUMAN_CONTACT_WORK)[K]>>[0];
    type IAnswer = ReturnType<ReturnType<(typeof HUMAN_CONTACT_WORK)[K]>>;
    if (input.divide !== undefined)
      return input.divide(kind, shared) as (
        items: readonly IItem[],
      ) => IAnswer[];
    const run = (HUMAN_CONTACT_WORK[kind] as (
      shared: unknown,
    ) => (
      item: IItem,
    ) => IAnswer)(
      shared,
    );
    return (items: readonly IItem[]): IAnswer[] => items.map(
      (item: IItem): IAnswer => run(item),
    );
  }

  /**
   * Own: a bone's carrying segment runs from its rest joint to the mean of its
   * child contact regions (ignoring embedded sub-bones such as jaw/eyes that do
   * not carry separate contact regions). A root whose contact children diverge
   * in opposite directions (such as the pelvis between spine and thighs) fits
   * as a closed part without end culling. A leaf runs along its parent's
   * direction to its region's farthest vertex with its distal end free.
   */
  function carrierSegment(
    bone: string,
    vertices: ArrayLike<number>,
  ): { segment: number[] | null; joined: [boolean, boolean] } {
    const start = restOf(bone).worldPosition;
    const parent: string | null = parents.get(bone) ?? null;
    const parentPos = parent === null ? null : restOf(parent).worldPosition;
    const children: IAutoMovieResolvedBone[] = (branches.get(bone) ?? [])
      .filter((child): boolean => {
        if (parentPos === null) return true;
        // Include only distal continuation children (`(child - start) · (start - parent) > 0`),
        // so embedded sub-bones that fold back toward the parent (such as `jaw` under `head`)
        // do not cull the carrier's distal surface.
        const cp = restOf(child).worldPosition;
        return (
          (cp.x - start.x) * (start.x - parentPos.x) +
            (cp.y - start.y) * (start.y - parentPos.y) +
            (cp.z - start.z) * (start.z - parentPos.z) >
          0
        );
      })
      .map((child): IAutoMovieResolvedBone => restOf(child));
    if (children.length > 0) {
      if (parent === null && children.length > 1) {
        let diverges: boolean = false;
        for (let i: number = 0; i < children.length && !diverges; ++i) {
          const ci = children[i]!.worldPosition;
          const ax: number = ci.x - start.x;
          const ay: number = ci.y - start.y;
          const az: number = ci.z - start.z;
          for (let j: number = i + 1; j < children.length; ++j) {
            const cj = children[j]!.worldPosition;
            if (
              ax * (cj.x - start.x) +
                ay * (cj.y - start.y) +
                az * (cj.z - start.z) <
              0
            ) {
              diverges = true;
              break;
            }
          }
        }
        if (diverges) return { segment: null, joined: [false, false] };
      }
      const end: number[] = [0, 0, 0];
      for (const child of children) {
        end[0] = end[0]! + child.worldPosition.x / children.length;
        end[1] = end[1]! + child.worldPosition.y / children.length;
        end[2] = end[2]! + child.worldPosition.z / children.length;
      }
      if (
        AutoMovieGeometryMath.hypot(end[0]! - start.x, end[1]! - start.y, end[2]! - start.z) >
          0
      )
        return {
          segment: [start.x, start.y, start.z, ...end],
          joined: [parent !== null, true],
        };
    }
    if (parent === null) return { segment: null, joined: [false, false] };
    const from = restOf(parent).worldPosition;
    const axis: number[] = [
      start.x - from.x,
      start.y - from.y,
      start.z - from.z,
    ];
    const length: number = AutoMovieGeometryMath.hypot(
      axis[0]!,
      axis[1]!,
      axis[2]!,
    );
    if (length <= 0) return { segment: null, joined: [false, false] };
    let reach: number = 0;
    for (let i: number = 0; i < vertices.length; ++i) {
      const v: number = vertices[i]!;
      reach = Math.max(
        reach,
        ((p[3 * v]! - start.x) * axis[0]! +
          (p[3 * v + 1]! - start.y) * axis[1]! +
          (p[3 * v + 2]! - start.z) * axis[2]!) /
          length,
      );
    }
    if (reach <= 0) return { segment: null, joined: [false, false] };
    return {
      segment: [
        start.x,
        start.y,
        start.z,
        start.x + (reach * axis[0]!) / length,
        start.y + (reach * axis[1]!) / length,
        start.z + (reach * axis[2]!) / length,
      ],
      joined: [true, false],
    };
  }
}

/** How far a joint bends, degrees. */
interface IBend extends IAutoMovieRigRange {
  /** Whether it bends about its flexion alone. */
  readonly hinge: boolean;
}

/**
 * Read how far a joint bends its child against its parent.
 *
 * A turn along the child folds nothing. A turn without a range goes all the way round.
 */
function bendOf(motion: IAutoMovieRigJointMotion): IBend {
  if (motion.type === "ball") {
    const swings: readonly IAutoMovieRigRange[] = [
      motion.x.range ?? ROUND,
      motion.y.range ?? ROUND,
    ];
    return {
      least: Math.min(...swings.map(({ least }) => least)),
      most: Math.max(...swings.map(({ most }) => most)),
      hinge: false,
    };
  }
  const flexion = motion.axes.find(({ id }) => id === "flexion");
  const { least, most }: IAutoMovieRigRange = flexion
    ? (flexion.range ?? ROUND)
    : { least: 0, most: 0 };
  return {
    least,
    most,
    hinge: !motion.axes.some(({ id }) => id === "abduction"),
  };
}

const ROUND: IAutoMovieRigRange = { least: -180, most: 180 };

/**
 * The contact pairs of a rig, baked by one joint's flexion or resolved per
 * pose.
 *
 * Own: a link's neighbour is the nearest link above it that also carries skin.
 * Any two that are not neighbours can meet. Two neighbours meet where the joint
 * between them bends past `FOLD`. A joint without abduction bends about one
 * axis, so their contact follows its flexion alone.
 *
 * @param held The links that carry skin of their own.
 */
function declarePairs(
  parents: ReadonlyMap<string, string | null>,
  bends: ReadonlyMap<string, IBend>,
  held: ReadonlySet<string>,
): {
  baked: {
    bone: string;
    pair: [string, string];
  }[];
  resolved: [string, string][];
} {
  const { baked, resolved }: ReturnType<typeof declarePairs> = {
    baked: [],
    resolved: [],
  };
  const neighbourOf = (
    bone: string,
  ): string | null => {
    let at: string | null = parents.get(bone) ?? null;
    while (at !== null && !held.has(at)) at = parents.get(at) ?? null;
    return at;
  };
  const parts: readonly string[] = [...parents.keys()].filter((link) =>
    held.has(link),
  );
  const neighbours = parts.map(neighbourOf);
  parts.forEach((bone: string, i: number): void => {
    const neighbour: string | null = neighbours[i]!;
    const bend: IBend | undefined = bends.get(bone);
    if (neighbour !== null && bend !== undefined) {
      if (Math.max(-bend.least, bend.most) > FOLD)
        if (bend.hinge) baked.push({ bone, pair: [bone, neighbour] });
        else resolved.push([bone, neighbour]);
    }
    for (let j = i + 1; j < parts.length; ++j)
      if (parts[j] !== neighbour && neighbours[j] !== bone)
        resolved.push([bone, parts[j]!]);
  });
  return { baked, resolved };
}

/**
 * Own: the bend, in degrees, past which a joint folds skin onto skin. A chin
 * reaches the neck at 45. Joints that reach 40 or less, such as a collarbone's,
 * only stretch and shorten the skin across them.
 */
const FOLD: number = 40;

/** Own: at most this many in-betweens per baked joint. */
const SAMPLES: number = 24;

/**
 * Own: maximum and minimum field centres per region. Scaling centres with
 * `ceil(1.8 * sqrt(regionVertices))` clamped to `[MIN_CENTRES, CENTRES]` gives
 * large regions (head, torso, thighs) 48-64 C2 HRBF centres (~2-4 ms each,
 * matching 2-3 mm RMS surface fidelity) and small phalanges 24 centres
 * (~0.4 ms each, < 1 mm RMS), avoiding the 9-12 mm RMS distortion seen at 18
 * centres while keeping dense `4N x 4N` solves fast.
 */
const CENTRES: number = 64;
const MIN_CENTRES: number = 24;

/** Whether two carrying segments are sagittal mirrors `(x, y, -z)`. */
function mirroredSegments(
  a: readonly number[] | null,
  b: readonly number[] | null,
): boolean {
  if (a === null || b === null) return a === b;
  if (a.length !== 6 || b.length !== 6) return false;
  return (
    isSagittalMirrorVec({ x: a[0]!, y: a[1]!, z: a[2]! }, { x: b[0]!, y: b[1]!, z: b[2]! }) &&
    isSagittalMirrorVec({ x: a[3]!, y: a[4]!, z: a[5]! }, { x: b[3]!, y: b[4]!, z: b[5]! })
  );
}

/** Reflect a fitted HRBF implicit region across the sagittal plane `z = 0`. */
function reflectImplicitRegion(
  source: IAutoMovieImplicitRegion,
): IAutoMovieImplicitRegion {
  const centres: number[] = new Array<number>(source.centres.length);
  for (let i: number = 0; i < source.centres.length; i += 3) {
    centres[i] = source.centres[i]!;
    centres[i + 1] = source.centres[i + 1]!;
    centres[i + 2] = -source.centres[i + 2]!;
  }
  const betas: number[] = new Array<number>(source.betas.length);
  for (let i: number = 0; i < source.betas.length; i += 3) {
    betas[i] = source.betas[i]!;
    betas[i + 1] = source.betas[i + 1]!;
    betas[i + 2] = -source.betas[i + 2]!;
  }
  const b = source.bounds;
  const segment = source.fit?.segment;
  const fit: IAutoMovieImplicitRegion.IFit | undefined = source.fit && {
    ...source.fit,
    joined: [...source.fit.joined],
    // Segment endpoints keep their joint order. Only box extrema swap.
    segment: segment ? [segment[0]!, segment[1]!, -segment[2]!, segment[3]!, segment[4]!, -segment[5]!] : null,
  };
  return {
    ...(fit && { fit }),
    centres,
    alphas: Array.from(source.alphas),
    betas,
    radius: source.radius,
    bounds: [b[0]!, b[1]!, -b[5]!, b[3]!, b[4]!, -b[2]!],
  };
}

/**
 * Reflect a sparse baked hinge sample across the sagittal plane, preserving strictly ascending
 * vertex order. Its angle and sampled error are those of the other side.
 */
function reflectBakedSample(
  sample: AutoMovieGeometryImplicitSkinning.IInBetweenSample,
  partners: Int32Array,
): AutoMovieGeometryImplicitSkinning.IInBetweenSample {
  const count: number = sample.vertices.length;
  if (count === 0)
    return { ...sample, vertices: new Int32Array(0), shifts: new Float64Array(0) };
  const across: Int32Array = new Int32Array(count);
  const order: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; ++i) {
    across[i] = partners[sample.vertices[i]!]!;
    order[i] = i;
  }
  order.sort((a: number, b: number): number => across[a]! - across[b]!);
  const vertices: Int32Array = new Int32Array(count);
  const shifts: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const row: number = order[i]!;
    vertices[i] = across[row]!;
    const src: number = 3 * row;
    const dst: number = 3 * i;
    shifts[dst] = sample.shifts[src]!;
    shifts[dst + 1] = sample.shifts[src + 1]!;
    shifts[dst + 2] = -sample.shifts[src + 2]!;
  }
  return { ...sample, vertices, shifts };
}

/** Whether every skin fold patch and its driving swings have an exact sagittal mirror. */
function mirroredCorrectiveFolds(
  folds: readonly IAutoMovieMeshSkinCorrectives.IFold[] | undefined,
  restByBone: ReadonlyMap<string, IAutoMovieResolvedBone>,
): boolean {
  if (!folds || folds.length === 0) return true;
  const swap = (name: string): string => mirrorBoneName(name) ?? name;
  const tol: number = 1e-5;
  const matchSwing = (
    a: IAutoMovieMeshSkinCorrectives.ISwing,
    b: IAutoMovieMeshSkinCorrectives.ISwing,
  ): boolean => {
    if (swap(a.bone) !== b.bone || swap(a.parent) !== b.parent) return false;
    const boneA = restByBone.get(a.bone);
    const boneB = restByBone.get(b.bone);
    const parentA = restByBone.get(a.parent);
    const parentB = restByBone.get(b.parent);
    if (!boneA || !boneB || !parentA || !parentB) return false;
    return (
      isSagittalMirrorVec(
        AutoMovieGeometryQuaternion.rotateVector(boneA.worldRotation, a.axis),
        AutoMovieGeometryQuaternion.rotateVector(boneB.worldRotation, b.axis),
        tol,
      ) &&
      isSagittalMirrorVec(
        AutoMovieGeometryQuaternion.rotateVector(parentA.worldRotation, a.toward),
        AutoMovieGeometryQuaternion.rotateVector(parentB.worldRotation, b.toward),
        tol,
      )
    );
  };
  const matchFold = (
    a: IAutoMovieMeshSkinCorrectives.IFold,
    b: IAutoMovieMeshSkinCorrectives.IFold,
  ): boolean =>
    a.passes === b.passes &&
    Math.abs(a.plateau - b.plateau) <= tol &&
    Math.abs(a.share - b.share) <= tol &&
    Math.abs(a.from - b.from) <= tol &&
    Math.abs(a.to - b.to) <= tol &&
    Math.abs(a.radius.x - b.radius.x) <= tol &&
    Math.abs(a.radius.y - b.radius.y) <= tol &&
    Math.abs(a.radius.z - b.radius.z) <= tol &&
    isSagittalMirrorVec(a.center, b.center, tol) &&
    a.swings.length === b.swings.length &&
    a.swings.every((sa) => b.swings.some((sb) => matchSwing(sa, sb)));
  return folds.every((fold) => folds.some((other) => matchFold(fold, other)));
}

/**
 * Whether two poses are exact sagittal mirrors in relative bone turns from rest.
 * Returns the set of bones that moved in either pose when mirrored, or `null` on mismatch.
 */
function mirroredRelativePose(
  rest: readonly IAutoMovieResolvedBone[],
  indexByName: ReadonlyMap<string, number>,
  bonesA: readonly IAutoMovieResolvedBone[],
  bonesB: readonly IAutoMovieResolvedBone[],
  turnedA: string,
  otherA: string,
): Set<string> | null {
  const deltaOf = (
    r: IAutoMovieResolvedBone,
    p: IAutoMovieResolvedBone,
  ): IAutoMovieQuaternion => AutoMovieGeometryQuaternion.multiply(p.worldRotation, AutoMovieGeometryQuaternion.inverse(r.worldRotation));
  const isIdentity = (q: IAutoMovieQuaternion): boolean =>
    Math.abs(q.x) <= 1e-6 && Math.abs(q.y) <= 1e-6 && Math.abs(q.z) <= 1e-6;
  const movedBones: Set<string> = new Set();
  for (let i: number = 0; i < rest.length; ++i) {
    const restA: IAutoMovieResolvedBone = rest[i]!;
    const mirrorName: string = mirrorBoneName(restA.bone) ?? restA.bone;
    const mi: number | undefined = indexByName.get(mirrorName);
    const deltaA: IAutoMovieQuaternion = deltaOf(restA, bonesA[i]!);
    if (mi === undefined) {
      if (!isIdentity(deltaA) || !isIdentity(deltaOf(restA, bonesB[i]!)))
        return null;
      continue;
    }
    const restB: IAutoMovieResolvedBone = rest[mi]!;
    const deltaB: IAutoMovieQuaternion = deltaOf(restB, bonesB[mi]!);
    const movedA: boolean =
      !isIdentity(deltaA) ||
      AutoMovieGeometrySolidVector.distance(
        [restA.worldPosition.x, restA.worldPosition.y, restA.worldPosition.z],
        [bonesA[i]!.worldPosition.x, bonesA[i]!.worldPosition.y, bonesA[i]!.worldPosition.z],
      ) > 1e-6;
    const movedB: boolean =
      !isIdentity(deltaB) ||
      AutoMovieGeometrySolidVector.distance(
        [restB.worldPosition.x, restB.worldPosition.y, restB.worldPosition.z],
        [bonesB[mi]!.worldPosition.x, bonesB[mi]!.worldPosition.y, bonesB[mi]!.worldPosition.z],
      ) > 1e-6;
    if (movedA) movedBones.add(restA.bone);
    if (movedB) movedBones.add(restB.bone);
    if (!movedA && !movedB && restA.bone !== turnedA && restA.bone !== otherA)
      continue;
    if (
      !isSagittalMirrorVec(restA.worldPosition, restB.worldPosition) ||
      !isSagittalMirrorVec(bonesA[i]!.worldPosition, bonesB[mi]!.worldPosition) ||
      !isSagittalMirrorQuat(deltaA, deltaB)
    )
      return null;
  }
  return movedBones;
}
