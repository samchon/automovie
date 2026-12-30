import {
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";
import type { IHumanSkinRings } from "./IHumanSkinRings";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { prepareTwistShares } from "./prepareTwistShares";
import { shareHumanRings } from "./shareHumanRings";
import { skinBoneBars } from "./skinBoneBars";
import { skinJointThickness } from "./skinJointThickness";

/**
 * Weigh how far each vertex of a body's own skin follows each of its joints.
 *
 * Every bone gives heat to the skin that sees it (`AutoMovieGeometrySkinning.weighBones`),
 * from the pieces that `skinBoneBars` lays. Around a joint the skin blends no wider than the
 * segment that turns there is thick (`skinJointThickness`), so an arm moves the armpit and
 * not the whole chest. Nothing is carried over from another body. A bone with twist helpers hands its share on to them (`prepareTwistShares`). A plate that
 * does not bend, such as a nail, follows the one joint that its vertices follow most.
 *
 * @returns A row for each vertex. `borrowed` names one vertex of each piece of skin that sees
 *   no bone and takes its heat from the nearest ones.
 */
export function weighSkinRows(input: IInput): IHumanBodyWeightDenseRows {
  const { positions, indices, palette, rest, parents, helpers, given, ends, branches, deriveBranches, held, rings, plates } =
    input;
  const meshPositions: number[] | Float32Array =
    Array.isArray(positions) || positions instanceof Float32Array
      ? positions
      : Array.from(positions);
  const meshIndices: number[] | Uint16Array | Uint32Array =
    Array.isArray(indices) || indices instanceof Uint16Array || indices instanceof Uint32Array
      ? indices
      : Array.from(indices);
  const mesh = { positions: meshPositions, indices: meshIndices };
  const caster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({
    ...mesh,
    normals: null,
    uvs: null,
    skin: null,
  });
  const rayOrigin: [number, number, number] = [0, 0, 0];
  const rayDir: [number, number, number] = [0, 0, 0];
  const depth = (
    from: IAutoMovieVector3,
    way: IAutoMovieVector3,
  ): number | null => {
    rayOrigin[0] = from.x;
    rayOrigin[1] = from.y;
    rayOrigin[2] = from.z;
    rayDir[0] = way.x;
    rayDir[1] = way.y;
    rayDir[2] = way.z;
    return caster.nearest(rayOrigin, rayDir, Infinity);
  };
  let mergedBranches: IInput["branches"] = branches;
  if (deriveBranches !== undefined) {
    const derived = deriveBranches(depth);
    if (derived.size > 0) {
      const combined = new Map(branches ?? []);
      for (const [bone, struts] of derived)
        if (!combined.has(bone)) combined.set(bone, struts);
      mergedBranches = combined;
    }
  }
  const body: Parameters<typeof skinBoneBars>[0] = {
    rest,
    parents,
    given,
    ends,
    ...(mergedBranches && { branches: mergedBranches }),
    depth,
  };
  const bars: ReturnType<typeof skinBoneBars> = skinBoneBars(body);
  const pieces = palette.map((joint) => bars.get(joint) ?? []);
  const thickness: ReturnType<typeof skinJointThickness> = skinJointThickness(
    body,
  );
  const alone: ReadonlyMap<number, ReadonlyMap<number, number>> = new Map(
    [...held].map(([v, slot]) => [v, new Map([[slot, 1]])]),
  );
  // A ring divides the shares found without it. Keep the first finding even
  // when the ring supplies heat to a piece that could see no bone.
  let borrowed: readonly number[] | undefined;
  const { weights, blind } = AutoMovieGeometrySkinning.weighBones(
    mesh,
    pieces,
    alone,
    thickness,
    caster,
    rings?.bones.size
      ? (open) => {
          borrowed = open.blind;
          return shareHumanRings(
            rings,
            palette,
            parents,
            open.weights,
            RESOLUTION,
          );
        }
      : undefined,
  );

  const slotCount: number = palette.length;
  const slotOf: ReadonlyMap<string, number> = new Map(
    palette.map((joint, slot): [string, number] => [joint, slot]),
  );
  const twists: ReturnType<typeof prepareTwistShares> = prepareTwistShares(
    rest,
    helpers,
    slotOf,
  );
  const readers = palette.map((joint) => twists.get(joint));
  const rigid: ReadonlyMap<number, number> = plateSlots();
  const vertexCount: number = positions.length / 3;
  const rows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(
    vertexCount,
  );
  // Scan column-major bone weight arrays linearly (slot outer, vertex inner) into a per-vertex
  // singly-linked sparse list. Iterating slots descending preserves exact ascending slot order
  // per vertex without striding across all bone arrays on every vertex.
  const head: Int32Array = new Int32Array(vertexCount).fill(-1);
  let capacity: number = Math.max(16, vertexCount * 4);
  let nextEntry: Int32Array = new Int32Array(capacity);
  let entrySlot: Int16Array = new Int16Array(capacity);
  let entryWeight: Float64Array = new Float64Array(capacity);
  let count: number = 0;
  for (let slot: number = weights.length - 1; slot >= 0; --slot) {
    const column: ArrayLike<number> = weights[slot]!;
    for (let v: number = 0; v < vertexCount; ++v) {
      const weight: number = column[v]!;
      // Below this the stored share of sixteen bits is zero.
      if (weight < RESOLUTION) continue;
      if (count === capacity) {
        capacity *= 2;
        const grownNext: Int32Array = new Int32Array(capacity);
        grownNext.set(nextEntry);
        nextEntry = grownNext;
        const grownSlot: Int16Array = new Int16Array(capacity);
        grownSlot.set(entrySlot);
        entrySlot = grownSlot;
        const grownWeight: Float64Array = new Float64Array(capacity);
        grownWeight.set(entryWeight);
        entryWeight = grownWeight;
      }
      nextEntry[count] = head[v]!;
      entrySlot[count] = slot;
      entryWeight[count] = weight;
      head[v] = count++;
    }
  }
  const values: Float64Array = new Float64Array(slotCount);
  const used: Int32Array = new Int32Array(slotCount);
  const vertexPlace: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  let listed: number = 0;
  let sum: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    listed = 0;
    sum = 0;
    const plate: number | undefined = rigid.get(plates[v]!);
    if (plate !== undefined) add(plate, 1);
    else {
      let placed: boolean = false;
      for (let e: number = head[v]!; e >= 0; e = nextEntry[e]!) {
        const slot: number = entrySlot[e]!;
        const weight: number = entryWeight[e]!;
        const share = readers[slot];
        if (share === undefined) add(slot, weight);
        else {
          if (!placed) {
            const v3: number = 3 * v;
            vertexPlace.x = positions[v3]!;
            vertexPlace.y = positions[v3 + 1]!;
            vertexPlace.z = positions[v3 + 2]!;
            placed = true;
          }
          share.distribute(vertexPlace, weight, add);
        }
      }
    }
    appendHumanBodyWeightDenseRow(rows, v, used, listed, values, sum);
    for (let k: number = 0; k < listed; ++k) values[used[k]!] = 0;
  }
  rows.borrowed = borrowed ?? blind;
  return rows;

  function add(slot: number, weight: number): void {
    if (weight <= 0) return;
    if (values[slot] === 0) used[listed++] = slot;
    values[slot] = values[slot]! + weight;
    sum += weight;
  }

  /** The joint that each plate follows most, summed over its vertices. */
  function plateSlots(): ReadonlyMap<number, number> {
    const sums: Map<number, Float64Array> = new Map();
    const plateVertices: number[] = [];
    for (let v: number = 0; v < plates.length; ++v) {
      const plate: number = plates[v]!;
      if (plate < 0) continue;
      plateVertices.push(v);
      if (!sums.has(plate)) sums.set(plate, new Float64Array(slotCount));
    }
    if (plateVertices.length === 0) return new Map();
    for (let slot: number = 0; slot < weights.length; ++slot) {
      const column: ArrayLike<number> = weights[slot]!;
      for (let i: number = 0; i < plateVertices.length; ++i) {
        const v: number = plateVertices[i]!;
        const own: Float64Array = sums.get(plates[v]!)!;
        own[slot] = own[slot]! + column[v]!;
      }
    }
    const result: Map<number, number> = new Map();
    for (const [plate, own] of sums) {
      let best: number = 0;
      for (let slot: number = 1; slot < own.length; ++slot)
        if (own[slot]! > own[best]!) best = slot;
      result.set(plate, best);
    }
    return result;
  }
}

interface IInput {
  /** Rest xyz triples, metres. */
  readonly positions: ArrayLike<number>;

  /** Triangle corners, facing outward. */
  readonly indices: ArrayLike<number>;

  /** Joint names in the order of the slots, bones and helpers. */
  readonly palette: readonly string[];

  /** The resolved bones of the rest pose. */
  readonly rest: readonly IAutoMovieResolvedBone[];

  /** The bone that each bone rides, or `null` for the root. */
  readonly parents: ReadonlyMap<string, string | null>;

  /** The skeleton's helpers in the palette. */
  readonly helpers: readonly IHumanHelper[];

  /** Bones whose skin moves by a law of its own, each with the bone that takes their heat. */
  readonly given: ReadonlyMap<string, string>;

  /** The points through which a bone runs from its joint to its end on the body, metres. */
  readonly ends: ReadonlyMap<string, readonly IAutoMovieVector3[]>;

  /** Additional straight pieces of a bone's own skeleton, such as ribs, metres. */
  readonly branches?: ReadonlyMap<
    string,
    readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[]
  >;

  /** Optional ray-clamped branch deriver reusing the mesh ray caster built here. */
  readonly deriveBranches?: (
    depth: (from: IAutoMovieVector3, way: IAutoMovieVector3) => number | null,
  ) => ReadonlyMap<
    string,
    readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[]
  >;

  /** The slot that a vertex follows alone, by vertex. */
  readonly held: ReadonlyMap<number, number>;

  /** Rings of skin at which the turns of the limbs end. */
  readonly rings?: IHumanSkinRings;

  /** Per vertex, the number of the plate to which it belongs, or -1 where it bends. */
  readonly plates: Int32Array;
}

/** The smallest share that sixteen bits tell from zero. */
const RESOLUTION: number = 1 / 65535;
