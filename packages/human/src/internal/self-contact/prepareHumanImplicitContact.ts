import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations as Inspection,
} from "@automovie/geometry";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieResolvedBone,
  IAutoMovieRigJointMotion,
  IAutoMovieRigRange,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { skinShapeSteps } from "../skin-rig/archive/skinShapeSteps";
import { leastHumanShift } from "../skin-rig/leastHumanShift";
import { listLinkParents } from "../skin-rig/listLinkParents";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { HUMAN_CONTACT_WORK } from "./HUMAN_CONTACT_WORK";
import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";
import type { IHumanContactFieldTask } from "./IHumanContactFieldTask";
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
 * Each baked contact is sampled from rest to the end of each side on which the
 * joint folds, until linear interpolation between samples stays within half the clearance, so that
 * it carries neither side across the crease.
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
 *   and the baked targets to append to the mesh's.
 */
export function prepareHumanImplicitContact(input: {
  mesh: IAutoMovieMesh;
  rig: IAutoMovieSkinRig;
  coordinates: ArrayLike<number>;
  owners: readonly string[];
  lining: ReadonlySet<string>;
  accuracy: number;
  divide?: IHumanWorkDivision;
  onProgress?: (part: string) => void;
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
  const normals: Float64Array = Inspection.computeAngleWeightedVertexNormals({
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
  const { poser, rest }: IHumanSkinPoser = prepareHumanSkinPoser(rig);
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
  // A hinge presses its limbs flat without a field.
  const resolvedNames: ReadonlySet<string> = new Set(declared.resolved.flat());
  const fieldTasks: IHumanContactFieldTask[] = names.flatMap(
    (bone: string, r: number): IHumanContactFieldTask[] => {
      if (!resolvedNames.has(bone)) return [];
      const regionVertices: Int32Array = members[r]!;
      const { segment, joined } = carrierSegment(bone, regionVertices);
      return [
        {
          region: r,
          vertices: regionVertices,
          segment,
          joined,
          samples: CENTRES,
        },
      ];
    },
  );

  const fields: (IAutoMovieImplicitRegion | null)[] = names.map(() => null);
  work("contactField", {
    positions: positionsF64,
    normals,
  })(fieldTasks).forEach((
    field: IAutoMovieImplicitRegion | null,
    i: number,
  ): void => {
    fields[fieldTasks[i]!.region] = field;
  });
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

  const bakeContext: IHumanContactBakeContext = {
    positions: mesh.positions,
    normals: mesh.normals,
    indices: mesh.indices,
    skin,
    carriers: names,
    vertexRegions,
    clearance,
    rig,
    jobs,
  };

  // A step asks for every joint at once, so it holds enough for each thread.
  const evaluate: (
    requests: readonly IHumanContactSampleRequest[],
  ) => IHumanContactSampleResult[] = work("contactSample", bakeContext);
  for (const { bone } of jobs) {
    input.onProgress?.(`bind.${bone}`);
    input.onProgress?.(`bake.${bone}`);
  }
  const keptByJob: IBakedSample[][] =
    AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch(
      jobs.map((
        { range: [from, to] }: IHumanContactBakeJob,
      ): AutoMovieGeometryImplicitSkinning.IInBetweenSpec => ({
        from,
        to,
        tolerance: clearance / 2,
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
 * Own: field centres per region. The same number on every region spaces them in
 * proportion to its size, so a finger keeps as much of its shape as a thigh.
 * Three times the paper's order of 50 keeps each dense fit near a tenth of a
 * second.
 */
const CENTRES: number = 150;
