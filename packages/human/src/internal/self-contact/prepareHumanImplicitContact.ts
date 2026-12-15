import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreImplicitSkinning,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHelperBone,
  IAutoMovieImplicitRegion,
  IAutoMovieJointAxes,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";
import type { IHumanContactExecutor } from "./IHumanContactExecutor";
import type { IHumanContactFieldTask } from "./IHumanContactFieldTask";
import type { IHumanContactMirror } from "./IHumanContactMirror";
import type { IHumanContactRunner } from "./IHumanContactRunner";
import type { IHumanContactSampleRequest } from "./IHumanContactSampleRequest";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";
import type { IHumanImplicitContact } from "./IHumanImplicitContact";
import { createHumanContactBakeEvaluator } from "./createHumanContactBakeEvaluator";
import { evaluateHumanContactFieldTask } from "./evaluateHumanContactFieldTask";
import { prepareHumanContactMirror } from "./prepareHumanContactMirror";
import { readHumanSelfContactRegions } from "./readHumanSelfContactRegions";

/**
 * Prepare the skin's implicit contact (Vaillant et al. 2013): one field per
 * region a contact pair names, the single-joint contacts baked as sparse
 * in-between targets driven by their joint's flexion, and the multi-joint
 * contacts left to `IAutoMovieMesh.contact`, resolved per pose.
 *
 * A body vertex belongs to the region of the humanoid bone its largest weight
 * binds, a helper's weight counting for the humanoid bone it hangs from; the
 * mouth's lining belongs to none.
 *
 * Own: the pairs are the contacts `f1@contact-matrix` declares (#5093). The
 * elbow and the knee are single-axis hinges whose flexion folds two regions
 * together, so their contact is a 1D function of that flexion angle and is
 * baked; multi-DOF joints (the hip and the head-neck junction, whose contact
 * depends on abduction, twist and parent trunk/neck flexion), the arm on the
 * torso, the limbs on each other and the hand on the face are resolved per
 * pose so a 1D neutral-abduction bake never stamps phantom indentations into
 * abducted or twisted poses. Each baked contact is sampled from extension to
 * the joint's flexion limit until linear interpolation between samples stays
 * within `TOLERANCE`.
 *
 * @param input.mesh The body mesh, skinned, with its rest normals and the
 *   targets preparation gave it so far.
 * @param input.batchMap Optional parallel map over the independent joint
 *   bakes and each interval's two quarter samples. Every bake is a pure
 *   function of the mesh and skeleton, results land at their input index and
 *   reduce in joint order, so the synchronous default and any worker-pool
 *   implementation produce bit-identical output.
 * @param input.onProgress Reports entry to region selection, field fitting,
 *   each joint's binding and baking, then selection of dynamic pairs.
 * @returns The contact to store on the mesh, null when no pair has fields,
 *   and the baked targets to append to the mesh's.
 */
export function prepareHumanImplicitContact(input: {
  mesh: IAutoMovieMesh;
  skeleton: IAutoMovieSkeleton;
  restBones: readonly IAutoMovieResolvedBone[];
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
  coordinates: ArrayLike<number>;
  owners: readonly string[];
  lining: ReadonlySet<string>;
  batchMap?: AutoMovieCoreImplicitSkinning.IBatchMap;
  /**
   * Optional host-provided deterministic parallel runner (for example backed
   * by Node `worker_threads` in `@automovie/cli`). When supplied, region field
   * fits, lockstep multi-joint adaptive bake waves and bilateral mirror probes
   * dispatch across workers with fixed-index reduction, keeping 1-worker,
   * N-worker and synchronous fallback outputs bit-identical.
   */
  runContact?: IHumanContactRunner;
  duringWork?: (pending?: () => boolean) => void;
  onProgress?: (part: string) => void;
}): IHumanImplicitContact {
  const { mesh, skeleton, restBones } = input;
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
  const normals: readonly number[] = mesh.normals;
  const helpers: readonly IAutoMovieHelperBone[] = skeleton.helpers ?? [];
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(
    skeleton.bones.map(
      (b: IAutoMovieBone): [AutoMovieHumanoidBone, IAutoMovieBone] => [
        b.bone,
        b,
      ],
    ),
  );
  // The pairs by bone, kept where the skeleton has both bones.
  const declared = declarePairs(skeleton);
  const names: AutoMovieHumanoidBone[] = [];
  const numbers: Map<AutoMovieHumanoidBone, number> = new Map();
  for (const pair of [
    ...declared.baked.flatMap((b) => b.pairs),
    ...declared.resolved,
  ])
    for (const bone of pair)
      if (!numbers.has(bone)) {
        numbers.set(bone, names.length);
        names.push(bone);
      }

  // Each vertex's region.
  const measured: ReturnType<typeof readHumanSelfContactRegions> =
    readHumanSelfContactRegions({
      skin,
      helpers,
      owners: input.owners,
      coordinates: input.coordinates,
      lining: input.lining,
      parts: [],
    });
  const regionIndices: Int32Array = new Int32Array(measured.regions.length);
  for (let i: number = 0; i < measured.regions.length; ++i)
    regionIndices[i] =
      numbers.get(measured.regions[i] as AutoMovieHumanoidBone) ?? -1;
  const vertexCount: number = measured.vertexRegions.length;
  const vertexRegions: Int32Array = new Int32Array(vertexCount);
  const memberCounts: Int32Array = new Int32Array(names.length);
  for (let v: number = 0; v < vertexCount; ++v) {
    const r: number = regionIndices[measured.vertexRegions[v]!]!;
    vertexRegions[v] = r;
    if (r >= 0) memberCounts[r] = memberCounts[r]! + 1;
  }

  // Each region's area, for its sample count.
  const area: Float64Array = new Float64Array(names.length);
  const p: number[] = mesh.positions;
  for (let t: number = 0; t < triangles.length; t += 3) {
    const a: number = triangles[t]!;
    const b: number = triangles[t + 1]!;
    const c: number = triangles[t + 2]!;
    const ux: number = p[3 * b]! - p[3 * a]!;
    const uy: number = p[3 * b + 1]! - p[3 * a + 1]!;
    const uz: number = p[3 * b + 2]! - p[3 * a + 2]!;
    const wx: number = p[3 * c]! - p[3 * a]!;
    const wy: number = p[3 * c + 1]! - p[3 * a + 1]!;
    const wz: number = p[3 * c + 2]! - p[3 * a + 2]!;
    const third: number =
      Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 6;
    // Unrolled in vertex order so the scan allocates no triple per triangle.
    const ra: number = vertexRegions[a]!;
    if (ra >= 0) area[ra] = area[ra]! + third;
    const rb: number = vertexRegions[b]!;
    if (rb >= 0) area[rb] = area[rb]! + third;
    const rc: number = vertexRegions[c]!;
    if (rc >= 0) area[rc] = area[rc]! + third;
  }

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
  const restByBone: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    new Map(
      restBones.map(
        (b: IAutoMovieResolvedBone): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [
          b.bone,
          b,
        ],
      ),
    );
  const restOf = (bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone =>
    restByBone.get(bone)!;
  const fieldTasks: IHumanContactFieldTask[] = names.map(
    (bone: AutoMovieHumanoidBone, r: number): IHumanContactFieldTask => {
      const regionVertices: Int32Array = members[r]!;
      const { segment, joined } = carrierSegment(bone, regionVertices);
      return {
        region: r,
        vertices: regionVertices,
        segment,
        joined,
        samples: Math.max(
          MIN_SAMPLES,
          Math.min(MAX_SAMPLES, Math.round(area[r]! / SPACING ** 2)),
        ),
      };
    },
  );

  const runSession = (
    executor?: IHumanContactExecutor,
  ): IHumanImplicitContact => {
    const fields: (IAutoMovieImplicitRegion | null)[] =
      executor === undefined
        ? fieldTasks.map(
            (task: IHumanContactFieldTask): IAutoMovieImplicitRegion | null =>
              evaluateHumanContactFieldTask(p, normals, task),
          )
        : executor.fitRegions({
            positions: p,
            normals,
            tasks: fieldTasks,
          }, input.duringWork);
    const fitted = (
      pair: readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone],
    ): boolean =>
      fields[numbers.get(pair[0])!] !== null &&
      fields[numbers.get(pair[1])!] !== null;
    const indexPair = (
      pair: readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone],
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
      clearance: CLEARANCE,
    };

    const targets: IAutoMovieMeshMorphTarget[] = [];
    // Verified bilateral joints copy the mirrored left bake; anything the
    // structural checks reject bakes independently on both sides.
    const mirrors: (IHumanContactMirror | null)[] = prepareHumanContactMirror({
      positions: mesh.positions,
      vertexRegions: base.vertexRegions,
      numbers,
      skeleton,
      restBones,
      jointAxes: input.jointAxes,
      restFrames: input.restFrames,
      hasField: (bone: AutoMovieHumanoidBone): boolean =>
        fields[numbers.get(bone)!] !== null,
      baked: declared.baked,
    });
    type IBakedSample = {
      angle: number;
      vertices: Int32Array;
      shifts: Float64Array;
    };
    const keptByJoint: (IBakedSample[] | undefined)[] = new Array<
      IBakedSample[] | undefined
    >(declared.baked.length).fill(undefined);
    const jobs: IHumanContactBakeJob[] = [];
    for (let joint: number = 0; joint < declared.baked.length; ++joint) {
      const baked = declared.baked[joint]!;
      const pairs: [number, number][] = baked.pairs
        .filter(fitted)
        .map(indexPair);
      const limit: number | undefined = bones.get(baked.bone)?.constraint
        ?.flexion?.max;
      if (pairs.length === 0 || limit === undefined || !(limit > 0)) continue;
      jobs.push({ joint, bone: baked.bone, pairs, limit });
    }

    const bakeContext: IHumanContactBakeContext = {
      positions: mesh.positions,
      normals: mesh.normals,
      indices: mesh.indices,
      skin,
      regions,
      carriers: names,
      vertexRegions: base.vertexRegions,
      clearance: CLEARANCE,
      skeleton,
      restBones,
      jointAxes: input.jointAxes,
      restFrames: input.restFrames,
      jobs,
    };

    const independentIndices: number[] = [];
    for (let jobIndex: number = 0; jobIndex < jobs.length; ++jobIndex)
      if (mirrors[jobs[jobIndex]!.joint] === null)
        independentIndices.push(jobIndex);

    if (executor !== undefined) {
      if (jobs.length > 0) {
        executor.withBakeContext(bakeContext, (sampleWave): void => {
          if (independentIndices.length > 0) {
            for (const jobIndex of independentIndices) {
              const bone: AutoMovieHumanoidBone = jobs[jobIndex]!.bone;
              input.onProgress?.(`bind.${bone}`);
              input.onProgress?.(`bake.${bone}`);
            }
            const independentSpecs: AutoMovieCoreImplicitSkinning.IInBetweenSpec[] =
              independentIndices.map(
                (
                  jobIndex: number,
                ): AutoMovieCoreImplicitSkinning.IInBetweenSpec => ({
                  from: 0,
                  to: jobs[jobIndex]!.limit,
                  tolerance: TOLERANCE,
                  limit: SAMPLES,
                }),
              );
            const bakedResults: IBakedSample[][] =
              AutoMovieCoreImplicitSkinning.bakeInBetweensBatch(
                independentSpecs,
                (
                  requests: readonly AutoMovieCoreImplicitSkinning.IInBetweenWaveRequest[],
                ): IHumanContactSampleResult[] =>
                  sampleWave(
                    requests.map(
                      (
                        req: AutoMovieCoreImplicitSkinning.IInBetweenWaveRequest,
                      ): IHumanContactSampleRequest => ({
                        jobIndex: independentIndices[req.specIndex]!,
                        angle: req.angle,
                      }),
                    ),
                  ),
              );
            for (let at: number = 0; at < independentIndices.length; ++at)
              keptByJoint[jobs[independentIndices[at]!]!.joint] =
                bakedResults[at]!;
          }

          // Batch all bilateral mirror verification probes into one parallel
          // wave, then fall back to lockstep baking for any rejected side.
          interface IMirrorCandidate {
            readonly jobIndex: number;
            readonly attempt: IBakedSample[];
            readonly probeAt: readonly number[];
            readonly requestOffset: number;
          }
          const candidates: IMirrorCandidate[] = [];
          const probeRequests: IHumanContactSampleRequest[] = [];
          const fallbackIndices: number[] = [];
          for (let jobIndex: number = 0; jobIndex < jobs.length; ++jobIndex) {
            const job: IHumanContactBakeJob = jobs[jobIndex]!;
            const mirror: IHumanContactMirror | null = mirrors[job.joint]!;
            if (mirror === null) continue;
            input.onProgress?.(`bind.${job.bone}`);
            input.onProgress?.(`bake.${job.bone}`);
            const sourceKept: IBakedSample[] | undefined =
              keptByJoint[mirror.source];
            if (sourceKept === undefined) {
              fallbackIndices.push(jobIndex);
              continue;
            }
            const attempt: IBakedSample[] = mirrorKeptSamples(
              sourceKept,
              mirror.vertexMirror,
            );
            const probeAt: number[] = [
              ...new Set([attempt.length >> 1, attempt.length - 1]),
            ];
            const requestOffset: number = probeRequests.length;
            for (const at of probeAt)
              probeRequests.push({ jobIndex, angle: attempt[at]!.angle });
            candidates.push({ jobIndex, attempt, probeAt, requestOffset });
          }
          if (probeRequests.length > 0) {
            const probeResults: IHumanContactSampleResult[] =
              sampleWave(probeRequests);
            for (const candidate of candidates) {
              let holds: boolean = true;
              for (let pIdx: number = 0; pIdx < candidate.probeAt.length; ++pIdx)
                if (
                  !mirrorProbeHolds(
                    candidate.attempt[candidate.probeAt[pIdx]!]!,
                    probeResults[candidate.requestOffset + pIdx]!,
                  )
                ) {
                  holds = false;
                  break;
                }
              if (holds) keptByJoint[jobs[candidate.jobIndex]!.joint] = candidate.attempt;
              else fallbackIndices.push(candidate.jobIndex);
            }
          }
          if (fallbackIndices.length > 0) {
            const fallbackSpecs: AutoMovieCoreImplicitSkinning.IInBetweenSpec[] =
              fallbackIndices.map(
                (
                  jobIndex: number,
                ): AutoMovieCoreImplicitSkinning.IInBetweenSpec => ({
                  from: 0,
                  to: jobs[jobIndex]!.limit,
                  tolerance: TOLERANCE,
                  limit: SAMPLES,
                }),
              );
            const fallbackResults: IBakedSample[][] =
              AutoMovieCoreImplicitSkinning.bakeInBetweensBatch(
                fallbackSpecs,
                (
                  requests: readonly AutoMovieCoreImplicitSkinning.IInBetweenWaveRequest[],
                ): IHumanContactSampleResult[] =>
                  sampleWave(
                    requests.map(
                      (
                        req: AutoMovieCoreImplicitSkinning.IInBetweenWaveRequest,
                      ): IHumanContactSampleRequest => ({
                        jobIndex: fallbackIndices[req.specIndex]!,
                        angle: req.angle,
                      }),
                    ),
                  ),
              );
            for (let at: number = 0; at < fallbackIndices.length; ++at)
              keptByJoint[jobs[fallbackIndices[at]!]!.joint] =
                fallbackResults[at]!;
          }
        }, input.duringWork);
      }
    } else {
      const evaluateSample: (
        jobIndex: number,
        angle: number,
      ) => IHumanContactSampleResult = createHumanContactBakeEvaluator(
        bakeContext,
      );
      const reported: Uint8Array = new Uint8Array(jobs.length);
      const reportJob = (jobIndex: number): void => {
        if (reported[jobIndex] === 1) return;
        reported[jobIndex] = 1;
        const bone: AutoMovieHumanoidBone = jobs[jobIndex]!.bone;
        input.onProgress?.(`bind.${bone}`);
        input.onProgress?.(`bake.${bone}`);
      };
      const samplerOf = (
        jobIndex: number,
      ): ((angle: number) => IHumanContactSampleResult) => {
        reportJob(jobIndex);
        return (angle: number): IHumanContactSampleResult =>
          evaluateSample(jobIndex, angle);
      };
      const bakeJob = (jobIndex: number): IBakedSample[] =>
        AutoMovieCoreImplicitSkinning.bakeInBetweens({
          from: 0,
          to: jobs[jobIndex]!.limit,
          tolerance: TOLERANCE,
          limit: SAMPLES,
          sample: samplerOf(jobIndex),
          batchMap: input.batchMap,
        });
      const batchMap: AutoMovieCoreImplicitSkinning.IBatchMap =
        input.batchMap ??
        (<T, U>(items: readonly T[], run: (item: T, index: number) => U): U[] =>
          items.map((item: T, index: number): U => run(item, index)));
      for (const jobIndex of independentIndices) reportJob(jobIndex);
      const bakedResults: IBakedSample[][] = batchMap(
        independentIndices,
        bakeJob,
      );
      for (let at: number = 0; at < independentIndices.length; ++at)
        keptByJoint[jobs[independentIndices[at]!]!.joint] = bakedResults[at]!;
      for (let jobIndex: number = 0; jobIndex < jobs.length; ++jobIndex) {
        const job: IHumanContactBakeJob = jobs[jobIndex]!;
        const mirror: IHumanContactMirror | null = mirrors[job.joint]!;
        if (mirror === null) continue;
        reportJob(jobIndex);
        const sourceKept: IBakedSample[] | undefined =
          keptByJoint[mirror.source];
        let copied: IBakedSample[] | undefined;
        if (sourceKept !== undefined) {
          const attempt: IBakedSample[] = mirrorKeptSamples(
            sourceKept,
            mirror.vertexMirror,
          );
          const probeAt: number[] = [
            ...new Set([attempt.length >> 1, attempt.length - 1]),
          ];
          const probe = samplerOf(jobIndex);
          let holds: boolean = true;
          for (const at of probeAt)
            if (!mirrorProbeHolds(attempt[at]!, probe(attempt[at]!.angle))) {
              holds = false;
              break;
            }
          if (holds) copied = attempt;
        }
        keptByJoint[job.joint] = copied ?? bakeJob(jobIndex);
      }
    }

    for (const job of jobs) {
      const kept: IBakedSample[] = keptByJoint[job.joint]!;
      kept.forEach((sample, k: number): void => {
        // Keep the original knots, including a neighbour that drops out entirely.
        // MPFB2 d9648f3, faceservice.py: SIGNIFICANT_SHIFT_MINIMUM is 0.0001
        // decimetres. All Human corrective targets store shifts in metres.
        const indices: number[] = [];
        const positions: number[] = [];
        for (let i: number = 0; i < sample.vertices.length; ++i) {
          const x: number = sample.shifts[3 * i]!;
          const y: number = sample.shifts[3 * i + 1]!;
          const z: number = sample.shifts[3 * i + 2]!;
          if (Math.hypot(x, y, z) <= 1e-5) continue;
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
          name: `contact.${job.bone}.${k}`,
          indices,
          positions,
          normals: null,
          driver: { bone: job.bone, axis: "flexion", curve: { points } },
        });
      });
    }

    input.onProgress?.("pairs");
    const resolved: [number, number][] = declared.resolved
      .filter(fitted)
      .map(indexPair);
    return {
      contact: resolved.length === 0 ? null : { ...base, pairs: resolved },
      targets,
    };
  };

  return input.runContact === undefined
    ? runSession(undefined)
    : input.runContact(runSession);

  /**
   * Own: a bone's carrying segment runs from its rest joint to the mean of its
   * child contact regions (ignoring embedded sub-bones such as jaw/eyes that do
   * not carry separate contact regions). A root whose contact children diverge
   * in opposite directions (such as the pelvis between spine and thighs) fits
   * as a closed part without end culling. A leaf runs along its parent's
   * direction to its region's farthest vertex with its distal end free.
   */
  function carrierSegment(
    bone: AutoMovieHumanoidBone,
    vertices: ArrayLike<number>,
  ): { segment: number[] | null; joined: [boolean, boolean] } {
    const start = restOf(bone).worldPosition;
    const parent: AutoMovieHumanoidBone | null =
      bones.get(bone)?.parent ?? null;
    const parentPos = parent === null ? null : restOf(parent).worldPosition;
    const children: IAutoMovieResolvedBone[] = skeleton.bones
      .filter((b: IAutoMovieBone): boolean => {
        if (b.parent !== bone || !numbers.has(b.bone)) return false;
        if (parentPos === null) return true;
        // Include only distal continuation children (`(child - start) · (start - parent) > 0`),
        // so embedded sub-bones that fold back toward the parent (such as `jaw` under `head`)
        // do not cull the carrier's distal surface.
        const cp = restOf(b.bone).worldPosition;
        return (
          (cp.x - start.x) * (start.x - parentPos.x) +
            (cp.y - start.y) * (start.y - parentPos.y) +
            (cp.z - start.z) * (start.z - parentPos.z) >
          0
        );
      })
      .map((b: IAutoMovieBone): IAutoMovieResolvedBone => restOf(b.bone));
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
        Math.hypot(end[0]! - start.x, end[1]! - start.y, end[2]! - start.z) > 0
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
    const length: number = Math.hypot(axis[0]!, axis[1]!, axis[2]!);
    if (!(length > 0)) return { segment: null, joined: [false, false] };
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
    if (!(reach > 0)) return { segment: null, joined: [false, false] };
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

/** The contact pairs by bone, baked by one joint's flexion or resolved per pose. */
function declarePairs(skeleton: Pick<IAutoMovieSkeleton, "bones">): {
  baked: {
    bone: AutoMovieHumanoidBone;
    pairs: [AutoMovieHumanoidBone, AutoMovieHumanoidBone][];
  }[];
  resolved: [AutoMovieHumanoidBone, AutoMovieHumanoidBone][];
} {
  const present: Set<AutoMovieHumanoidBone> = new Set(
    skeleton.bones.map((b: IAutoMovieBone): AutoMovieHumanoidBone => b.bone),
  );
  const both = (
    pair: [AutoMovieHumanoidBone, AutoMovieHumanoidBone],
  ): boolean => present.has(pair[0]) && present.has(pair[1]);
  const sides = ["left", "right"] as const;
  const baked: {
    bone: AutoMovieHumanoidBone;
    pairs: [AutoMovieHumanoidBone, AutoMovieHumanoidBone][];
  }[] = [
    ...sides.flatMap(
      (side) =>
        [
          {
            bone: `${side}LowerArm` as const,
            pairs: [[`${side}LowerArm`, `${side}UpperArm`]],
          },
          {
            bone: `${side}LowerLeg` as const,
            pairs: [[`${side}LowerLeg`, `${side}UpperLeg`]],
          },
        ] as {
          bone: AutoMovieHumanoidBone;
          pairs: [AutoMovieHumanoidBone, AutoMovieHumanoidBone][];
        }[],
    ),
  ];
  const hand = (side: "left" | "right"): AutoMovieHumanoidBone[] =>
    skeleton.bones
      .map((b: IAutoMovieBone): AutoMovieHumanoidBone => b.bone)
      .filter(
        (bone: AutoMovieHumanoidBone): boolean =>
          bone === `${side}Hand` ||
          (bone.startsWith(side) &&
            /(Thumb|Index|Middle|Ring|Little)/.test(bone)),
      );
  const resolved: [AutoMovieHumanoidBone, AutoMovieHumanoidBone][] = [
    ...sides.flatMap(
      (side): [AutoMovieHumanoidBone, AutoMovieHumanoidBone][] => {
        const other = side === "left" ? "right" : "left";
        const torso: AutoMovieHumanoidBone[] = ["chest", "upperChest", "spine"];
        const reach: AutoMovieHumanoidBone[] = [
          `${side}LowerArm`,
          ...hand(side),
        ];
        return [
          // The arm on the torso in adduction.
          ...[...torso, `${side}Shoulder` as const].map(
            (region): [AutoMovieHumanoidBone, AutoMovieHumanoidBone] => [
              `${side}UpperArm`,
              region,
            ],
          ),
          // The forearm and the hand across the chest, onto the other arm and
          // onto the face.
          ...reach.flatMap(
            (part): [AutoMovieHumanoidBone, AutoMovieHumanoidBone][] =>
              [
                ...torso,
                `${other}Shoulder` as const,
                `${other}UpperArm` as const,
                "head" as const,
                "jaw" as const,
              ].map(
                (region): [AutoMovieHumanoidBone, AutoMovieHumanoidBone] => [
                  part,
                  region,
                ],
              ),
          ),
        ];
      },
    ),
    // The thighs on the pelvis and lower spine (3-DOF ball-and-socket hip;
    // resolving per pose accounts for abduction, twist and trunk flexion).
    ["leftUpperLeg", "hips"],
    ["leftUpperLeg", "spine"],
    ["rightUpperLeg", "hips"],
    ["rightUpperLeg", "spine"],
    // The legs on each other.
    ["leftUpperLeg", "rightUpperLeg"],
    ["leftLowerLeg", "rightLowerLeg"],
    ["leftUpperLeg", "rightLowerLeg"],
    ["leftLowerLeg", "rightUpperLeg"],
    // The head and jaw on the neck and chest (3-DOF cervical flexion/tilt/twist).
    ["head", "neck"],
    ["jaw", "neck"],
    ["head", "upperChest"],
    ["jaw", "upperChest"],
  ];
  return {
    baked: baked
      .map((b) => ({ bone: b.bone, pairs: b.pairs.filter(both) }))
      .filter((b): boolean => present.has(b.bone) && b.pairs.length > 0),
    resolved: resolved.filter(both),
  };
}

/**
 * Copy one joint's kept bake samples onto its verified mirror side: vertices
 * renumbered by the weld bijection and re-sorted ascending, x and y shifts
 * copied bit-exactly, z negated (an exact IEEE operation, sign flip only).
 */
function mirrorKeptSamples(
  kept: readonly {
    angle: number;
    vertices: Int32Array;
    shifts: Float64Array;
  }[],
  vertexMirror: Int32Array,
): { angle: number; vertices: Int32Array; shifts: Float64Array }[] {
  return kept.map(
    (sample: {
      angle: number;
      vertices: Int32Array;
      shifts: Float64Array;
    }): { angle: number; vertices: Int32Array; shifts: Float64Array } => {
      const count: number = sample.vertices.length;
      const order: Int32Array = new Int32Array(count);
      for (let i: number = 0; i < count; ++i) order[i] = i;
      order.sort(
        (a: number, b: number): number =>
          vertexMirror[sample.vertices[a]!]! - vertexMirror[sample.vertices[b]!]!,
      );
      const vertices: Int32Array = new Int32Array(count);
      const shifts: Float64Array = new Float64Array(3 * count);
      for (let i: number = 0; i < count; ++i) {
        const at: number = order[i]!;
        vertices[i] = vertexMirror[sample.vertices[at]!]!;
        shifts[3 * i] = sample.shifts[3 * at]!;
        shifts[3 * i + 1] = sample.shifts[3 * at + 1]!;
        shifts[3 * i + 2] = -sample.shifts[3 * at + 2]!;
      }
      return { angle: sample.angle, vertices, shifts };
    },
  );
}

/**
 * Whether one mirrored copy agrees with the mirror side's own pipeline output
 * at the same angle. The vertex sets must coincide exactly; the shifts
 * compare within one nanometre, because the field fit does not reproduce
 * bit-exactly under reflection (its least-squares solve rounds mirrored
 * inputs a few ulps apart even in the unmirrored components), while genuine
 * asymmetry — different weights, axes or frames — moves shifts by orders of
 * magnitude more. The copy itself stays a bit-exact mirror of the source
 * bake, so output determinism is unaffected either way.
 */
function mirrorProbeHolds(
  copied: { vertices: Int32Array; shifts: Float64Array },
  raw: { vertices: Int32Array; shifts: Float64Array },
): boolean {
  if (copied.vertices.length !== raw.vertices.length) return false;
  for (let i: number = 0; i < copied.vertices.length; ++i) {
    if (copied.vertices[i] !== raw.vertices[i]) return false;
    if (
      Math.abs(copied.shifts[3 * i]! - raw.shifts[3 * i]!) > PROBE_TOLERANCE ||
      Math.abs(copied.shifts[3 * i + 1]! - raw.shifts[3 * i + 1]!) >
        PROBE_TOLERANCE ||
      Math.abs(copied.shifts[3 * i + 2]! - raw.shifts[3 * i + 2]!) >
        PROBE_TOLERANCE
    )
      return false;
  }
  return true;
}

/**
 * Own: probe agreement bound, one nanometre — six orders above the reflected
 * fit's ulp noise (~1e-15 relative) and four below the 1e-5 m emission keeps.
 */
const PROBE_TOLERANCE: number = 1e-9;

/**
 * Own: each side stops half the contact tolerance short of the crease, so the
 * two sides stay within `REFINEMENT` of each other and read as touching.
 */
const CLEARANCE: number = AutoMovieCoreFilmTolerance.REFINEMENT / 2;

/**
 * Own: baked in-betweens interpolate the contact within half the clearance,
 * inside the `REFINEMENT` the issue allows, so interpolation cannot carry
 * either side across the crease.
 */
const TOLERANCE: number = CLEARANCE / 2;

/** Own: at most this many in-betweens per baked joint. */
const SAMPLES: number = 24;

/**
 * Own: one field centre per 15 mm square of region area, between the paper's
 * order of 50 centres for a small region and a cap that keeps each dense fit
 * near a tenth of a second.
 */
const SPACING: number = 0.015;
const MIN_SAMPLES: number = 24;
const MAX_SAMPLES: number = 150;
