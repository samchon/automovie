import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryMeshInspectionOperations as Inspection,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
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

import { skinShapeSteps } from "../skin-rig/archive/skinShapeSteps";
import { HUMAN_CONTACT_WORK } from "./HUMAN_CONTACT_WORK";
import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";
import type { IHumanContactFieldTask } from "./IHumanContactFieldTask";
import type { IHumanContactMirror } from "./IHumanContactMirror";
import type { IHumanContactSampleRequest } from "./IHumanContactSampleRequest";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";
import type { IHumanImplicitContact } from "./IHumanImplicitContact";
import type { IHumanWorkDivision } from "./IHumanWorkDivision";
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
 * Own: the skeleton gives the pairs (`declarePairs`). A hinge folds its two
 * regions together by one angle, so their contact is baked over that angle.
 * Every other contact depends on more than one angle and is resolved per pose.
 * Each baked contact is sampled from extension to the joint's flexion limit
 * until linear interpolation between samples stays within `TOLERANCE`.
 *
 * @param input.mesh The body mesh, skinned, with its rest normals and the
 *   targets preparation gave it so far.
 * @param input.divide Do the fields and the samples in several threads. The
 *   result is the same.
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
  divide?: IHumanWorkDivision;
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
  // The fields need the surface's own normals. The mesh's normals weight each
  // triangle by its area, so they turn with the diagonal that splits a flat
  // face. A corner's angle is the same under every split (Thurmer and Wuthrich
  // 1998, "Computing vertex normals from polygonal facets").
  const normals: Float64Array = Inspection.computeAngleWeightedVertexNormals({
    vertices: Float64Array.from(mesh.positions),
    triangles: Uint32Array.from(triangles),
  }).normals;
  const helpers: readonly IAutoMovieHelperBone[] = skeleton.helpers ?? [];
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(
    skeleton.bones.map(
      (b: IAutoMovieBone): [AutoMovieHumanoidBone, IAutoMovieBone] => [
        b.bone,
        b,
      ],
    ),
  );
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
  const held: Uint8Array = new Uint8Array(measured.regions.length);
  for (const region of measured.vertexRegions) held[region] = 1;
  const declared = declarePairs(
    skeleton,
    new Set(measured.regions.filter((_, i: number): boolean => held[i] === 1)),
  );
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
  const restByBone: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    new Map(
      restBones.map(
        (
          b: IAutoMovieResolvedBone,
        ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [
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
        samples: CENTRES,
      };
    },
  );

  const fields: (IAutoMovieImplicitRegion | null)[] = work("contactField", {
    positions: Float64Array.from(p),
    normals,
  })(fieldTasks);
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
  type IBakedSample = AutoMovieGeometryImplicitSkinning.IInBetweenSample;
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

  // A step asks for every joint at once, so it holds enough for each thread.
  const evaluate: (
    requests: readonly IHumanContactSampleRequest[],
  ) => IHumanContactSampleResult[] = work("contactSample", bakeContext);
  function bakeJobs(indices: readonly number[]): void {
    AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch(
      indices.map((
        index: number,
      ): AutoMovieGeometryImplicitSkinning.IInBetweenSpec => ({
        from: 0,
        to: jobs[index]!.limit,
        tolerance: TOLERANCE,
        limit: SAMPLES,
      })),
      (requests): IHumanContactSampleResult[] =>
        evaluate(
          requests.map(({ specIndex, angle }): IHumanContactSampleRequest => ({
            job: indices[specIndex]!,
            angle,
          })),
        ),
    ).forEach((kept, at: number): void => {
      keptByJoint[jobs[indices[at]!]!.joint] = kept;
    });
  }
  function report(index: number): void {
    const { bone }: IHumanContactBakeJob = jobs[index]!;
    input.onProgress?.(`bind.${bone}`);
    input.onProgress?.(`bake.${bone}`);
  }
  independentIndices.forEach(report);
  bakeJobs(independentIndices);

  // A mirrored bake is kept where the other side's own samples agree with it.
  const copies: { index: number; kept: IBakedSample[]; probes: number[] }[] = [];
  jobs.forEach(({ joint }: IHumanContactBakeJob, index: number): void => {
    const mirror: IHumanContactMirror | null = mirrors[joint]!;
    if (mirror === null) return;
    report(index);
    const source: IBakedSample[] | undefined = keptByJoint[mirror.source];
    const kept: IBakedSample[] =
      source === undefined ? [] : mirrorKeptSamples(source, mirror.vertexMirror);
    copies.push({
      index,
      kept,
      probes: source === undefined ? [] : [...new Set([kept.length >> 1, kept.length - 1])],
    });
  });
  const probed: IHumanContactSampleResult[] = evaluate(
    copies.flatMap(({ index, kept, probes }): IHumanContactSampleRequest[] =>
      probes.map(
        (at: number): IHumanContactSampleRequest => ({
          job: index,
          angle: kept[at]!.angle,
        }),
      ),
    ),
  );
  let read: number = 0;
  bakeJobs(
    copies.flatMap(({ index, kept, probes }): number[] => {
      const own: IHumanContactSampleResult[] = probed.slice(read, (read += probes.length));
      if (
        probes.length === 0 ||
        !probes.every((at: number, i: number): boolean => mirrorProbeHolds(kept[at]!, own[i]!))
      )
        return [index];
      keptByJoint[jobs[index]!.joint] = kept;
      return [];
    }),
  );

  // A shift counts by the whole steps in which the skin stores it.
  const steps: number = skinShapeSteps("positions");
  const stored = (shift: number): number => Math.round(shift * steps) / steps;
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
        if (Math.hypot(stored(x), stored(y), stored(z)) <= 1e-5) continue;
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
        driver: { factors: [{ type: "joint", bone: job.bone, axis: "flexion", curve: { points } }] },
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

/**
 * The contact pairs of a skeleton, baked by one joint's flexion or resolved
 * per pose.
 *
 * Own: a bone's neighbour is the nearest bone above it that also carries skin.
 * Any two that are not neighbours can meet. Two neighbours meet where the joint
 * between them bends past `FOLD`. A joint without abduction bends about one
 * axis, so their contact follows its flexion alone.
 *
 * @param held The bones that carry skin.
 */
function declarePairs(
  skeleton: Pick<IAutoMovieSkeleton, "bones">,
  held: ReadonlySet<string>,
): {
  baked: {
    bone: AutoMovieHumanoidBone;
    pairs: [AutoMovieHumanoidBone, AutoMovieHumanoidBone][];
  }[];
  resolved: [AutoMovieHumanoidBone, AutoMovieHumanoidBone][];
} {
  const { baked, resolved }: ReturnType<typeof declarePairs> = {
    baked: [],
    resolved: [],
  };
  const above: Map<AutoMovieHumanoidBone, AutoMovieHumanoidBone | null> =
    new Map(
      skeleton.bones.map(
        (b: IAutoMovieBone): [
          AutoMovieHumanoidBone,
          AutoMovieHumanoidBone | null,
        ] => [b.bone, b.parent],
      ),
    );
  const neighbourOf = (
    bone: AutoMovieHumanoidBone,
  ): AutoMovieHumanoidBone | null => {
    let at: AutoMovieHumanoidBone | null = above.get(bone) ?? null;
    while (at !== null && !held.has(at)) at = above.get(at) ?? null;
    return at;
  };
  const parts: IAutoMovieBone[] = skeleton.bones.filter(
    (b: IAutoMovieBone): boolean => held.has(b.bone),
  );
  parts.forEach(({ bone, constraint }: IAutoMovieBone, i: number): void => {
    const neighbour: AutoMovieHumanoidBone | null = neighbourOf(bone);
    if (neighbour !== null) {
      const { min, max }: IAutoMovieAngleRange =
        constraint?.flexion ?? { min: 0, max: 0 };
      if (Math.max(-min, max) > FOLD)
        if ((constraint?.abduction ?? null) === null)
          baked.push({ bone, pairs: [[bone, neighbour]] });
        else resolved.push([bone, neighbour]);
    }
    for (const { bone: other } of parts.slice(i + 1))
      if (other !== neighbour && neighbourOf(other) !== bone)
        resolved.push([bone, other]);
  });
  return { baked, resolved };
}

/**
 * Own: the bend, in degrees, past which a joint folds skin onto skin. A chin
 * reaches the neck at 45. Joints that reach 40 or less, such as a collarbone's,
 * only stretch and shorten the skin across them.
 */
const FOLD: number = 40;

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
const CLEARANCE: number = Tolerance.FILM_REFINEMENT / 2;

/**
 * Own: baked in-betweens interpolate the contact within half the clearance,
 * inside the `REFINEMENT` the issue allows, so interpolation cannot carry
 * either side across the crease.
 */
const TOLERANCE: number = CLEARANCE / 2;

/** Own: at most this many in-betweens per baked joint. */
const SAMPLES: number = 24;

/**
 * Own: field centres per region. The same number on every region spaces them in
 * proportion to its size, so a finger keeps as much of its shape as a thigh.
 * Three times the paper's order of 50 keeps each dense fit near a tenth of a
 * second.
 */
const CENTRES: number = 150;
