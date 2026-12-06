import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPreparedPhysicalGeometryShape } from "./IPreparedPhysicalGeometryShape";
import { createNativePhysicalGeometryQueries } from "./createNativePhysicalGeometryQueries";
import { preparePhysicalGeometryContact } from "./preparePhysicalGeometryContact";
import { preparePhysicalGeometryPairSweep } from "./preparePhysicalGeometryPairSweep";
import { preparePhysicalGeometryShape } from "./preparePhysicalGeometryShape";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;
type Pose = IAutoMovieRigidTransform;
type Found = [number, number, IAutoMovieContactReceipt];

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const PLACED = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };

/** Sphere, capsule and box in turn, each a 0.1 m reach about its bone. */
function shape(index: number): IAutoMoviePhysicalShape {
  const base = { id: `s${index}`, material: "solid", transform: PLACED };
  switch (index % 3) {
    case 0:
      return { ...base, kind: "sphere", radius: 0.1 };
    case 1:
      return { ...base, kind: "capsule", radius: 0.05, halfLength: 0.05 };
    default:
      return { ...base, kind: "box", halfExtents: { x: 0.08, y: 0.06, z: 0.04 } };
  }
}

/** Owners of six shapes each, three across the scene. */
const OWNERS: readonly number[] = Array.from({ length: 18 }, (_, index) => Math.floor(index / 6));

function prepare(geometry: Queries, owners: readonly number[] = OWNERS): IPreparedPhysicalGeometryShape[] {
  return owners.map((owner, index) => preparePhysicalGeometryShape(geometry, { body: `b${owner}`, bone: `bone${index}`, shape: shape(index) }));
}

/** A turn of `angle` radians about the axis (1, 2, 3) normalised. */
function turn(angle: number): Pose["rotation"] {
  const s: number = Math.sin(angle / 2) / Math.sqrt(14);
  return { x: s, y: 2 * s, z: 3 * s, w: Math.cos(angle / 2) };
}

/**
 * Frame k: the owners close in from x = -1, 0 and 1 and pass through one
 * another, so boxes meet, part and swap order along x.
 */
function poses(k: number, spread: number = 1): Pose[] {
  return OWNERS.map((owner, index) => {
    const slot: number = index % 6;
    const toward: number = (owner - 1) * spread * (1 - k / 6);
    return { position: { x: toward + 0.07 * slot, y: 0.05 * (slot % 2), z: 0.03 * owner }, rotation: turn(0.3 * k + slot + owner) };
  });
}

/** Every non-null receipt of every cross-owner pair, ascending by pair. */
function reference(geometry: Queries, shapes: readonly IPreparedPhysicalGeometryShape[], owners: readonly number[], at: readonly Pose[], t: number): Found[] {
  const found: Found[] = [];
  for (let i: number = 0; i < shapes.length; ++i)
    for (let j: number = i + 1; j < shapes.length; ++j) {
      if (owners[i] === owners[j]) continue;
      const receipt = preparePhysicalGeometryContact(geometry, shapes[i]!, shapes[j]!)(at[i]!, at[j]!, t);
      if (receipt !== null) found.push([i, j, receipt]);
    }
  return found;
}

/** The receipts of the listed pairs of one sweep. */
function swept(sweep: ReturnType<typeof preparePhysicalGeometryPairSweep>, count: number, at: readonly Pose[], t: number): { listed: number; found: Found[] } {
  const keys: readonly number[] = sweep.sweep(at);
  const found: Found[] = [];
  for (const key of keys) {
    const i: number = Math.floor(key / count);
    const receipt = sweep.contact(i, key - i * count, t);
    if (receipt !== null) found.push([i, key - i * count, receipt]);
  }
  return { listed: keys.length, found };
}

/** Poses whose position and rotation reads tally into `reads` by shape. */
function counted(at: readonly Pose[], reads: number[]): Pose[] {
  return at.map((pose, index) => ({
    get position() {
      ++reads[index]!;
      return pose.position;
    },
    get rotation() {
      ++reads[index]!;
      return pose.rotation;
    },
  }));
}

const CROSS: number = (18 * 17) / 2 - 3 * ((6 * 5) / 2);

describe("preparePhysicalGeometryPairSweep", () => {
  it("lists a superset of the touching pairs and reads the same receipts, ascending, in any frame order", () => {
    const geometry = createNativePhysicalGeometryQueries();
    const shapes = prepare(geometry);
    const sweep = preparePhysicalGeometryPairSweep(geometry, shapes, OWNERS);
    const other = preparePhysicalGeometryPairSweep(geometry, shapes, OWNERS);
    const frames: number[] = Array.from({ length: 13 }, (_, k) => k);
    const shuffled: number[] = frames.map((k) => (k * 5) % 13);
    let touching: number = 0;
    let culled: number = 0;
    for (const k of [...frames, ...[...frames].reverse(), ...shuffled]) {
      const at: Pose[] = poses(k);
      const expected: Found[] = reference(geometry, shapes, OWNERS, at, k);
      const read = swept(sweep, 18, at, k);
      assert.deepEqual(read.found, expected, `frame ${k}`);
      // A second sweep interleaved with the first shares no order with it.
      assert.deepEqual(swept(other, 18, poses(12 - k), 12 - k).found, reference(geometry, shapes, OWNERS, poses(12 - k), 12 - k));
      touching += expected.length;
      culled += CROSS - read.listed;
    }
    assert.ok(touching > 0 && culled > 0, `${touching} touching, ${culled} culled`);
  });

  it("bounds each shape once per sweep and reads no pair of a scene whose owners stand apart", () => {
    const geometry = createNativePhysicalGeometryQueries();
    const shapes = prepare(geometry);
    const sweep = preparePhysicalGeometryPairSweep(geometry, shapes, OWNERS);
    // A lone shape's bounds read sets the per-shape cost of one sweep.
    const single: number[] = [0];
    shapes[0]!.native!.bounds(counted(poses(0, 4), single)[0]!);
    const reads: number[] = new Array<number>(18).fill(0);
    for (let k: number = 0; k < 4; ++k) assert.equal(sweep.sweep(counted(poses(k, 4), reads)).length, 0);
    assert.deepEqual(reads, new Array<number>(18).fill(4 * single[0]!));
    // The pair-by-pair reader bounds both shapes of each of 108 pairs per frame.
    const old: number[] = new Array<number>(18).fill(0);
    for (let k: number = 0; k < 4; ++k) assert.deepEqual(reference(geometry, shapes, OWNERS, counted(poses(k, 4), old), k), []);
    assert.deepEqual(old, new Array<number>(18).fill(4 * 12 * single[0]!));
  });

  it("pairs a shape without native geometry, and every shape under a replaced contact method, with each other owner", () => {
    const geometry = createNativePhysicalGeometryQueries();
    const shapes = prepare(geometry);
    const loose: IPreparedPhysicalGeometryShape[] = shapes.map((prepared, index) => (index % 7 === 3 ? { collider: prepared.collider } : prepared));
    const sweep = preparePhysicalGeometryPairSweep(geometry, loose, OWNERS);
    for (const k of [0, 2, 4, 6, 12]) {
      // Owners stand apart: only shapes 3, 10 and 17, one per owner, pair, each with
      // the 12 shapes of the other owners, their three pairs among them listed once.
      if (k < 6) assert.equal(sweep.sweep(poses(k, 4)).length, 3 * 12 - 3);
      assert.deepEqual(swept(sweep, 18, poses(k), k).found, reference(geometry, loose, OWNERS, poses(k), k));
    }
    let calls: number = 0;
    const native: Queries["contact"] = geometry.contact;
    geometry.contact = (...args) => (++calls, native(...args));
    const replaced = preparePhysicalGeometryPairSweep(geometry, shapes, OWNERS);
    const at: Pose[] = poses(6);
    const read = swept(replaced, 18, at, 6);
    assert.deepEqual([read.listed, calls], [CROSS, CROSS]);
    assert.deepEqual(read.found, reference(geometry, shapes, OWNERS, at, 6));
  });
});
