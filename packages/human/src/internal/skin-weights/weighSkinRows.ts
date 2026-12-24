import {
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { prepareTwistShares } from "./prepareTwistShares";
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
 * @returns A row for the first vertex of each seam position. `borrowed` names one vertex
 *   of each piece of skin that sees no bone and takes its heat from the nearest ones.
 */
export function weighSkinRows(input: IInput): IHumanBodyWeightDenseRows {
  const { positions, indices, coincident, palette, rest, parents, helpers, given, ends, held, plates } =
    input;
  const count: number = coincident.length;
  // The solve sees each seam position once.
  const compact: Int32Array = new Int32Array(count);
  const firsts: number[] = [];
  for (let v: number = 0; v < count; ++v)
    compact[v] = coincident[v] === v
      ? firsts.push(v) - 1
      : compact[coincident[v]!]!;
  const triangles: number[] = [];
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c]: number[] = [0, 1, 2].map((k) => compact[indices[t + k]!]!);
    if (a !== b && b !== c && c !== a) triangles.push(a!, b!, c!);
  }
  const mesh: { positions: number[]; indices: number[] } = {
    positions: firsts.flatMap((v) => [0, 1, 2].map((k) => positions[3 * v + k]!)),
    indices: triangles,
  };
  const caster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({
    ...mesh,
    normals: null,
    uvs: null,
    skin: null,
  });
  const body: Parameters<typeof skinBoneBars>[0] = {
    rest,
    parents,
    given,
    ends,
    depth: (from, way): number | null =>
      caster.nearest([from.x, from.y, from.z], [way.x, way.y, way.z], Infinity),
  };
  const bars: ReturnType<typeof skinBoneBars> = skinBoneBars(body);
  const { weights, blind } = AutoMovieGeometrySkinning.weighBones(
    mesh,
    palette.map((joint) => bars.get(joint) ?? []),
    new Map(
      [...held].map(([v, slot]) => [compact[v]!, new Map([[slot, 1]])]),
    ),
    skinJointThickness(body),
  );

  const slotOf: ReadonlyMap<string, number> = new Map(
    palette.map((joint, slot): [string, number] => [joint, slot]),
  );
  const twists: ReturnType<typeof prepareTwistShares> = prepareTwistShares(rest, helpers);
  const readers = palette.map((joint) => twists.get(joint));
  const rigid: ReadonlyMap<number, number> = plateSlots();
  const rows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(count);
  const values: Float64Array = new Float64Array(palette.length);
  const used: Int32Array = new Int32Array(palette.length);
  let listed: number = 0;
  let sum: number = 0;
  firsts.forEach((v, i): void => {
    listed = 0;
    sum = 0;
    const plate: number | undefined = rigid.get(plates[v]!);
    if (plate !== undefined) add(plate, 1);
    else weights.forEach((row, slot): void => {
      const weight: number = row[i]!;
      // Below this the stored share of sixteen bits is zero.
      if (weight < RESOLUTION) return;
      const share = readers[slot];
      if (share === undefined) add(slot, weight);
      else
        for (const part of share(placeOf(v)))
          add(slotOf.get(part.bone)!, weight * part.share);
    });
    appendHumanBodyWeightDenseRow(rows, v, used, listed, values, sum);
    for (let k: number = 0; k < listed; ++k) values[used[k]!] = 0;
  });
  rows.borrowed = blind.map((i) => firsts[i]!);
  return rows;

  function add(slot: number, weight: number): void {
    if (weight <= 0) return;
    if (values[slot] === 0) used[listed++] = slot;
    values[slot] = values[slot]! + weight;
    sum += weight;
  }

  function placeOf(v: number): IAutoMovieVector3 {
    return {
      x: positions[3 * v]!,
      y: positions[3 * v + 1]!,
      z: positions[3 * v + 2]!,
    };
  }

  /** The joint that each plate follows most, summed over its vertices. */
  function plateSlots(): ReadonlyMap<number, number> {
    const sums: Map<number, Float64Array> = new Map();
    firsts.forEach((v, i): void => {
      const plate: number = plates[v]!;
      if (plate < 0) return;
      const own: Float64Array = sums.get(plate) ?? new Float64Array(palette.length);
      weights.forEach((row, slot): void => {
        own[slot] = own[slot]! + row[i]!;
      });
      sums.set(plate, own);
    });
    return new Map(
      [...sums].map(([plate, own]): [number, number] => [
        plate,
        own.reduce((best, weight, slot) => (weight > own[best]! ? slot : best), 0),
      ]),
    );
  }
}

interface IInput {
  /** Rest xyz triples, metres. */
  readonly positions: ArrayLike<number>;

  /** Triangle corners, facing outward. */
  readonly indices: ArrayLike<number>;

  /** The first vertex at each seam position. */
  readonly coincident: Int32Array;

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

  /** The slot that a vertex follows alone, by the first vertex of its seam position. */
  readonly held: ReadonlyMap<number, number>;

  /** Per vertex, the number of the plate to which it belongs, or -1 where it bends. */
  readonly plates: Int32Array;
}

/** The smallest share that sixteen bits tell from zero. */
const RESOLUTION: number = 1 / 65535;
