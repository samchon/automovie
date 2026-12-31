import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { prepareTestRelaxedProjector } from "../test/implicit-surface/prepareTestRelaxedProjector";
import { readTestSurface } from "../test/implicit-surface/readTestSurface";
import type { IImplicitProjector } from "./IImplicitProjector";
import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";
import { bakeImplicitInBetweens } from "./bakeImplicitInBetweens";
import { compactField } from "./compactField";
import { evaluateHermiteField } from "./evaluateHermiteField";
import { fitImplicitRegion } from "./fitImplicitRegion";
import { prepareImplicitContact } from "./prepareImplicitContact";
import { prepareImplicitGrid } from "./prepareImplicitGrid";
import { prepareImplicitRegionIndex } from "./prepareImplicitRegionIndex";
import { prepareImplicitRegions } from "./prepareImplicitRegions";
import { prepareRegionSurface } from "./prepareRegionSurface";

const RADIUS: number = 0.03;
const HALF: number = 0.1;
const RINGS: number = 41;
const AROUND: number = 32;
const CLEARANCE: number = 2.5e-4;

interface IProjected {
  vertices: Int32Array;
  shifts: Float64Array;
}

/** A capped tube along x through the origin: rings, then the two cap centres. */
function capsule(): { positions: number[]; normals: number[]; indices: number[] } {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i < RINGS; ++i)
    for (let j: number = 0; j < AROUND; ++j) {
      const angle: number = (2 * Math.PI * j) / AROUND;
      positions.push(-HALF + (2 * HALF * i) / (RINGS - 1), RADIUS * Math.cos(angle), RADIUS * Math.sin(angle));
      normals.push(0, Math.cos(angle), Math.sin(angle));
    }
  const low: number = RINGS * AROUND;
  positions.push(-HALF, 0, 0, HALF, 0, 0);
  normals.push(-1, 0, 0, 1, 0, 0);
  for (let i: number = 0; i + 1 < RINGS; ++i)
    for (let j: number = 0; j < AROUND; ++j) {
      const a: number = i * AROUND + j;
      const b: number = i * AROUND + ((j + 1) % AROUND);
      indices.push(a, a + AROUND, b, b, a + AROUND, b + AROUND);
    }
  for (let j: number = 0; j < AROUND; ++j) {
    const next: number = (j + 1) % AROUND;
    indices.push(low, j, next);
    indices.push(low + 1, (RINGS - 1) * AROUND + next, (RINGS - 1) * AROUND + j);
  }
  return { positions, normals, indices };
}

function turn(axis: [number, number, number], angle: number): IAutoMovieQuaternion {
  const s: number = Math.sin(angle / 2);
  return { x: axis[0] * s, y: axis[1] * s, z: axis[2] * s, w: Math.cos(angle / 2) };
}

function bone(position: [number, number, number], rotation: IAutoMovieQuaternion): IAutoMovieResolvedBone {
  return {
    bone: "chassis",
    localRotation: rotation,
    worldPosition: { x: position[0], y: position[1], z: position[2] },
    worldRotation: rotation,
  };
}

function rotate(q: IAutoMovieQuaternion, p: readonly number[]): [number, number, number] {
  const tx: number = 2 * (q.y * p[2]! - q.z * p[1]!);
  const ty: number = 2 * (q.z * p[0]! - q.x * p[2]!);
  const tz: number = 2 * (q.x * p[1]! - q.y * p[0]!);
  return [
    p[0]! + q.w * tx + (q.y * tz - q.z * ty),
    p[1]! + q.w * ty + (q.z * tx - q.x * tz),
    p[2]! + q.w * tz + (q.x * ty - q.y * tx),
  ];
}

/**
 * Two capsules along x, each carried rigidly by a bone at its centre: A at the
 * origin and B resting `lift` above it.
 */
function fixture(lift: number, lowerRadius: number = RADIUS) {
  const shape = capsule();
  const count: number = shape.positions.length / 3;
  const restBones: IAutoMovieResolvedBone[] = [bone([0, 0, 0], turn([1, 0, 0], 0)), bone([0, 0, lift], turn([1, 0, 0], 0))];
  const restPositions: number[] = [];
  const restNormals: number[] = [];
  for (const carrier of restBones) {
    const scale: number = carrier === restBones[0] ? lowerRadius / RADIUS : 1;
    for (let v: number = 0; v < count; ++v) {
      restPositions.push(
        shape.positions[3 * v]! + carrier.worldPosition.x,
        scale * shape.positions[3 * v + 1]! + carrier.worldPosition.y,
        scale * shape.positions[3 * v + 2]! + carrier.worldPosition.z,
      );
      restNormals.push(shape.normals[3 * v]!, shape.normals[3 * v + 1]!, shape.normals[3 * v + 2]!);
    }
  }
  const vertexRegions: Int32Array = new Int32Array(2 * count).fill(1, count);
  const regions: IAutoMovieImplicitRegion[] = [0, 1].map((r: number): IAutoMovieImplicitRegion => {
    const centre: IAutoMovieResolvedBone["worldPosition"] = restBones[r]!.worldPosition;
    const field: IAutoMovieImplicitRegion | null = fitImplicitRegion(
      restPositions,
      restNormals,
      Array.from({ length: count }, (_, v: number): number => r * count + v),
      [centre.x - HALF, centre.y, centre.z, centre.x + HALF, centre.y, centre.z],
      [false, false],
      50,
    );
    assert.ok(field !== null);
    return field;
  });
  const half: number = shape.indices.length / 3;
  const indices: number[] = [...shape.indices, ...shape.indices.map((i: number): number => i + count)];
  const measure = prepareMeshSelfContact({
    positions: restPositions,
    normals: null,
    uvs: null,
    indices,
    skin: null,
  });
  return {
    restBones,
    restPositions,
    restNormals,
    indices,
    regions,
    vertexRegions,

    /** B lowered from its rest to `gap` above contact and turned about z. */
    pose(gap: number, angle: number): IAutoMovieResolvedBone[] {
      return [restBones[0]!, bone([0, 0, lowerRadius + RADIUS + gap], turn([0, 0, 1], angle))];
    },

    /** Rigid skinning: each capsule follows its bone from rest. */
    skin(posed: readonly IAutoMovieResolvedBone[]): Float64Array {
      const out: Float64Array = new Float64Array(restPositions.length);
      for (let v: number = 0; v < 2 * count; ++v) {
        const r: number = vertexRegions[v]!;
        const rest: IAutoMovieResolvedBone = restBones[r]!;
        const moved: IAutoMovieResolvedBone = posed[r]!;
        const turned: number[] = rotate(moved.worldRotation, [
          restPositions[3 * v]! - rest.worldPosition.x,
          restPositions[3 * v + 1]! - rest.worldPosition.y,
          restPositions[3 * v + 2]! - rest.worldPosition.z,
        ]);
        out[3 * v] = turned[0]! + moved.worldPosition.x;
        out[3 * v + 1] = turned[1]! + moved.worldPosition.y;
        out[3 * v + 2] = turned[2]! + moved.worldPosition.z;
      }
      return out;
    },

    prepare(): (posed: readonly IAutoMovieResolvedBone[], positions: ArrayLike<number>) => IProjected {
      return prepareImplicitContact({
        regions,
        carriers: [0, 1],
        restBones,
        restPositions,
        vertexRegions,
        pairs: [[0, 1]],
        clearance: CLEARANCE,
      });
    },

    /** Crossing pairs with one triangle on each capsule. */
    crossings(positions: Float64Array): number {
      return measure(positions).crossings.filter((c): boolean => c.triangle < half !== c.other < half).length;
    },
  };
}

function apply(positions: Float64Array, projected: IProjected): Float64Array {
  const out: Float64Array = positions.slice();
  projected.vertices.forEach((v: number, at: number): void => {
    for (let k: number = 0; k < 3; ++k) out[3 * v + k] = out[3 * v + k]! + projected.shifts[3 * at + k]!;
  });
  return out;
}

function cornerNormal(positions: ArrayLike<number>, indices: readonly number[], t: number): number[] {
  const at = (k: number, d: number): number => positions[3 * indices[t + k]! + d]!;
  const u: number[] = [0, 1, 2].map((d: number): number => at(1, d) - at(0, d));
  const w: number[] = [0, 1, 2].map((d: number): number => at(2, d) - at(0, d));
  return [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
}

/** Triangles `after` turns over against `skin` that `before` kept upright. */
function turnedOver(
  skin: ArrayLike<number>,
  before: ArrayLike<number>,
  after: ArrayLike<number>,
  indices: readonly number[],
): number {
  let count: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const n: number[] = cornerNormal(skin, indices, t);
    const side = (p: ArrayLike<number>): number => {
      const m: number[] = cornerNormal(p, indices, t);
      return n[0]! * m[0]! + n[1]! * m[1]! + n[2]! * m[2]!;
    };
    if (side(before) > 0 && !(side(after) > 0)) ++count;
  }
  return count;
}

/** The largest relative edge change from `skin`. */
function edgeStrain(skin: ArrayLike<number>, moved: ArrayLike<number>, indices: readonly number[]): number {
  let worst: number = 0;
  for (let t: number = 0; t < indices.length; t += 3)
    for (let k: number = 0; k < 3; ++k) {
      const a: number = 3 * indices[t + k]!;
      const b: number = 3 * indices[t + ((k + 1) % 3)]!;
      const length = (p: ArrayLike<number>): number => Math.hypot(p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!);
      worst = Math.max(worst, Math.abs(length(moved) / length(skin) - 1));
    }
  return worst;
}

function largest(projected: IProjected): number {
  let worst: number = 0;
  for (let at: number = 0; at < projected.vertices.length; ++at)
    worst = Math.max(worst, Math.hypot(projected.shifts[3 * at]!, projected.shifts[3 * at + 1]!, projected.shifts[3 * at + 2]!));
  return worst;
}

const NONE: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const link = (at: readonly number[], turn: IAutoMovieQuaternion = NONE): IAutoMovieResolvedBone => ({
  bone: "chassis", localRotation: turn, worldRotation: turn, worldPosition: { x: at[0]!, y: at[1]!, z: at[2]! },
});
function carry({ worldPosition: p, worldRotation: q }: IAutoMovieResolvedBone, from: IAutoMovieVector3, at: readonly number[]): number[] {
  const [x, y, z] = rotate(q, [at[0]! - from.x, at[1]! - from.y, at[2]! - from.z]);
  return [x + p.x, y + p.y, z + p.z];
}

interface IScene {
  readonly positions: number[];
  readonly normals: number[];
  readonly indices: number[];
  readonly regions: IAutoMovieImplicitRegion[];
  readonly vertexRegions: number[];
  readonly rest: IAutoMovieResolvedBone[];
  /** Share of the second link at each vertex. */
  readonly shares: number[];
  readonly poses: IAutoMovieResolvedBone[][];
}

/** A surface of revolution about x, by its stations of position, radius and slope of the radius, moved by `lift` in z. */
function revolve(stations: readonly (readonly [number, number, number])[], around: number, lift: number, into: IScene): number[] {
  const base: number = into.positions.length / 3;
  for (const [x, radius, slope] of stations)
    for (let j: number = 0; j < around; ++j) {
      const [c, s] = [Math.cos((2 * Math.PI * j) / around), Math.sin((2 * Math.PI * j) / around)];
      const length: number = Math.hypot(1, slope);
      into.positions.push(x, radius * c, radius * s + lift);
      into.normals.push(-slope / length, c / length, s / length);
    }
  for (let i: number = 0; i + 1 < stations.length; ++i)
    for (let j: number = 0; j < around; ++j) {
      const a: number = base + i * around + j;
      const b: number = base + i * around + ((j + 1) % around);
      into.indices.push(a, b, a + around, b, b + around, a + around);
    }
  return Array.from({ length: stations.length * around }, (_, at): number => base + at);
}

const empty = (rest: IAutoMovieResolvedBone[], poses: IAutoMovieResolvedBone[][]): IScene => ({
  positions: [], normals: [], indices: [], regions: [], vertexRegions: [], rest, shares: [], poses,
});

/** Two spheres of 0.04 m that press into each other by up to 0.03 m while one of them turns. */
function spheres(): IScene {
  const poses = Array.from({ length: 31 }, (_, k) => [link([0, 0, 0]), link([0, 0, 0.08 - k / 1000], turn([1, 0, 0], k / 60))]);
  const scene: IScene = empty([link([0, 0, 0]), link([0, 0, 0.09])], poses);
  const stations = Array.from({ length: 25 }, (_, i): [number, number, number] => {
    const angle: number = ((i + 0.5) * Math.PI) / 25;
    return [-0.04 * Math.cos(angle), 0.04 * Math.sin(angle), 1 / Math.tan(angle)];
  });
  for (const [region, lift] of [0, 0.09].entries()) {
    const vertices: number[] = revolve(stations, 32, lift, scene);
    scene.vertexRegions.push(...vertices.map(() => region));
    scene.shares.push(...vertices.map(() => region));
    scene.regions.push(fitImplicitRegion(scene.positions, scene.normals, vertices, null, [false, false], 50)!);
  }
  return scene;
}

/** A tube of 0.03 m that bends in its middle until its halves meet. */
function tube(): IScene {
  const poses = Array.from({ length: 31 }, (_, k) => [link([0, 0, 0]), link([0, 0, 0], turn([0, 1, 0], 2 + k / 50))]);
  const scene: IScene = empty([link([0, 0, 0]), link([0, 0, 0])], poses);
  const stations = Array.from({ length: 82 }, (_, i): [number, number, number] => [(i - 40.5) / 200, 0.03, 0]);
  const vertices: number[] = revolve(stations, 32, 0, scene);
  for (const vertex of vertices) {
    const x: number = scene.positions[3 * vertex]!;
    const at: number = Math.min(1, Math.max(0, x / 0.06 + 0.5));
    scene.vertexRegions.push(x < 0 ? 0 : 1);
    scene.shares.push(at * at * (3 - 2 * at));
  }
  for (const region of [0, 1])
    scene.regions.push(fitImplicitRegion(
      scene.positions, scene.normals, vertices.filter((vertex) => scene.vertexRegions[vertex] === region),
      region ? [0, 0, 0, 0.2, 0, 0] : [-0.2, 0, 0, 0, 0, 0], [region === 1, region === 0], 50, 0.05,
    )!);
  return scene;
}

/** A tube of 0.03 m that sinks across one of 0.01 m until their axes meet. */
function crossing(): IScene {
  const poses = Array.from({ length: 31 }, (_, k) => [link([0, 0, 0]), link([0, 0, 0.04 * (1 - k / 30)], turn([0, 0, 1], 1.5))]);
  const scene: IScene = empty([link([0, 0, 0]), link([0, 0, 0.07])], poses);
  for (const [region, lift] of [0, 0.07].entries()) {
    const stations = Array.from({ length: 41 }, (_, i): [number, number, number] => [(i - 20) / 200, region ? 0.03 : 0.01, 0]);
    const vertices: number[] = revolve(stations, 32, lift, scene);
    scene.vertexRegions.push(...vertices.map(() => region));
    scene.shares.push(...vertices.map(() => region));
    scene.regions.push(fitImplicitRegion(
      scene.positions, scene.normals, vertices, [-0.1, 0, lift, 0.1, 0, lift], [false, false], 50,
    )!);
  }
  return scene;
}

test.each([["spheres", spheres], ["tube", tube], ["crossing", crossing]] as const)(
  "the contact hold preserves face orientation over %s",
  (name, build) => {
    const scene = build();
    const { positions, indices, vertexRegions, rest, shares } = scene;
    const project = prepareImplicitContact({
      regions: scene.regions, carriers: [0, 1], restBones: rest, restPositions: positions, restNormals: scene.normals,
      indices, vertexRegions, pairs: [[0, 1]], clearance: CLEARANCE,
    });
    let largestPush = 0;
    for (const [step, posed] of scene.poses.entries()) {
      const skin = Float64Array.from(shares.flatMap((share, v) => {
        const at = positions.slice(3 * v, 3 * v + 3);
        const first = carry(posed[0]!, rest[0]!.worldPosition, at);
        const second = carry(posed[1]!, rest[1]!.worldPosition, at);
        return first.map((value, d) => (1 - share) * value + share * second[d]!);
      }));
      const projection = project(posed, skin);
      largestPush = Math.max(largestPush, largest(projection));
      const after = apply(skin, projection);
      assert.equal(turnedOver(skin, skin, after, indices), 0, `${name}, step ${step}`);
    }
    assert.ok(largestPush > CLEARANCE);
  },
);

describe("prepareImplicitContact", () => {
  const apart = fixture(0.07);

  test("keeps the thin capsule oriented as contact passes its axis", (): void => {
    const thin: ReturnType<typeof fixture> = fixture(0.07, 0.01);
    const project: ReturnType<typeof prepareImplicitContact> = prepareImplicitContact({
      ...thin,
      carriers: [0, 1],
      pairs: [[0, 1]],
      clearance: CLEARANCE,
    });
    // Orthogonal axes meet at 40 mm of overlap. At 10 mm the larger
    // capsule touches the smaller one's axis.
    for (const depth of [0, 0.002, 0.01, 0.025, 0.04]) {
      const posed: IAutoMovieResolvedBone[] = thin.pose(-depth, Math.PI / 2);
      const skin: Float64Array = thin.skin(posed);
      const result: IProjected = project(posed, skin);
      const after: Float64Array = apply(skin, result);
      assert.ok(result.vertices.some((v: number): boolean => thin.vertexRegions[v] === 0));
      assert.equal(turnedOver(skin, skin, after, thin.indices), 0, `depth ${depth} m`);
      if (depth <= 0.002) {
        const top: number = ((RINGS - 1) / 2) * AROUND + AROUND / 4;
        const bottom: number = top + AROUND / 2 + RINGS * AROUND + 2;
        assert.ok(after[3 * top + 2]! < after[3 * bottom + 2]!);
        assert.equal(thin.crossings(after), 0);
      }
    }
  });

  test("a deepening contact moves every vertex evenly", (): void => {
    // Two tubes without caps, as a skin cut at its joints. The upper one sinks
    // across the lower one. A vertex's push may outrun the tube, since the
    // crease turns, but it never leaps as it crosses the other's skin.
    const SINK: number = 5e-5;
    const ends: number[] = [0, 1].flatMap((r: number): number[] => [0, 1].map((end: number): number => r * (RINGS * AROUND + 2) + RINGS * AROUND + end));
    const project: ReturnType<typeof prepareImplicitContact> = prepareImplicitContact({
      ...apart,
      indices: apart.indices.filter((_: number, i: number): boolean =>
        [0, 1, 2].every((k: number): boolean => !ends.includes(apart.indices[i - (i % 3) + k]!))),
      carriers: [0, 1],
      pairs: [[0, 1]],
      clearance: CLEARANCE,
    });
    let before: Float64Array | undefined;
    let worst: number = 0;
    for (let i: number = 0; i <= 160; ++i) {
      const posed: IAutoMovieResolvedBone[] = apart.pose(5e-4 - i * SINK, 0.35 * Math.PI);
      const skin: Float64Array = apart.skin(posed);
      const pushed: Float64Array = apply(new Float64Array(skin.length), project(posed, skin));
      if (before !== undefined)
        for (let o: number = 0; o < pushed.length; o += 3)
          worst = Math.max(worst, Math.hypot(pushed[o]! - before[o]!, pushed[o + 1]! - before[o + 1]!, pushed[o + 2]! - before[o + 2]!));
      before = pushed;
    }
    assert.ok(worst < 2.5 * SINK, `a push leapt ${worst / SINK} times as far as the tube sank`);
  });

  test("a vertex moves exactly onto the crease of two plane fields, and only from the invaded side", (): void => {
    // f0 = 1/2, f1 = 1/2 + x. The crease is x = 0 and the open
    // surface supplies exactly the distance needed to reach it.
    let refits: number = 0;
    let distances: number = 0;
    const surface: IRegionSurfaceQuery = {
      open: true,
      refit: (): void => {
        ++refits;
      },
      signedDistance: (x: number): number => {
        ++distances;
        return -x;
      },
      clears: (): boolean => false,
    };
    const index: IImplicitRegionIndex = {
      gridOf: (r: number): ((
        x: number, y: number, z: number, gradient?: Float64Array,
      ) => number) => (
        x: number, _y: number, _z: number, gradient?: Float64Array,
      ): number => {
        if (gradient !== undefined) {
          gradient.fill(0);
          gradient[0] = r;
        }
        return 0.5 + r * x;
      },
      surfaceFactoryOf: (): (() => IRegionSurfaceQuery) => (): IRegionSurfaceQuery => surface,
      restSurfaceOf: (): IRegionSurfaceQuery => surface,
      regionTrisOf: (): null => null,
      geodesicToPartner: (): null => null,
    };
    const fixed: IAutoMovieResolvedBone = bone([0, 0, 0], turn([1, 0, 0], 0));
    const field: IAutoMovieImplicitRegion = {
      bounds: [-1, -1, -1, 1, 1, 1],
      radius: 1,
      centres: [0, 0, 0],
      alphas: [1],
      betas: [0, 0, 0],
    };
    const projector: IImplicitProjector = prepareImplicitRegions({
      regions: [field, field],
      carriers: [0, 1],
      restBones: [fixed, fixed],
      restPositions: [-0.25, 0, 0],
      vertexRegions: [0],
      pairs: [[0, 1]],
      clearance: 0,
    }, index).instantiate();
    assert.equal(projector.place([fixed, fixed]), true);
    for (const x of [0.125, 0.0625]) {
      const result: IProjected = projector.project([x, 0, 0]);
      assert.deepEqual(result.vertices, Int32Array.of(0));
      assert.deepEqual(result.shifts, Float64Array.of(-x, 0, 0));
    }

    // Move self's field down by 1/4 without changing either gradient.
    // The crease now admits x = -1/8, but the partner's field budget
    // excludes it. Positive x still needs the posed and rest distances.
    const seam: IImplicitRegionIndex = {
      ...index,
      gridOf: (r: number): ((
        x: number, y: number, z: number, gradient?: Float64Array,
      ) => number) => r === 0
        ? (_x: number, _y: number, _z: number, out?: Float64Array): number => {
            out?.fill(0);
            return 0.25;
          }
        : index.gridOf(r),
      geodesicToPartner: (): Map<number, number> => new Map([[0, 0.25]]),
    };
    const connected: IImplicitProjector = prepareImplicitRegions({
      regions: [field, field],
      carriers: [0, 1],
      restBones: [fixed, fixed],
      restPositions: [-0.5, 0, 0],
      vertexRegions: [0],
      pairs: [[0, 1]],
      clearance: 0,
    }, seam).instantiate();
    refits = 0;
    distances = 0;
    for (const x of [-0.125, 0, -0.0625]) {
      assert.equal(connected.place([fixed, fixed]), true);
      assert.equal(connected.project([x, 0, 0]).vertices.length, 0);
    }
    assert.equal(refits, 0);
    assert.equal(distances, 0);
    for (const x of [0.125, 0.0625]) {
      assert.equal(connected.place([fixed, fixed]), true);
      const result: IProjected = connected.project([x, 0, 0]);
      assert.deepEqual(result.vertices, Int32Array.of(0));
      assert.deepEqual(result.shifts, Float64Array.of(-x, 0, 0));
    }

    // At rest the vertex lay 1/2 inside the partner's field, deeper than any
    // pose below, so no pose moves it.
    const deep: IImplicitProjector = prepareImplicitRegions({
      regions: [field, field],
      carriers: [0, 1],
      restBones: [fixed, fixed],
      restPositions: [0.5, 0, 0],
      vertexRegions: [0],
      pairs: [[0, 1]],
      clearance: 0,
    }, {
      ...seam,
      gridOf: (r: number): ReturnType<IImplicitRegionIndex["gridOf"]> => r === 0
        ? (x: number, _y: number, _z: number, out?: Float64Array): number => {
            out?.fill(0);
            return x < 0.25 ? 0.25 : 2;
          }
        : index.gridOf(r),
    }).instantiate();
    for (const x of [0.125, 0.0625]) {
      assert.equal(deep.place([fixed, fixed]), true);
      assert.equal(deep.project([x, 0, 0]).vertices.length, 0);
    }
  });

  test("a push that a face holds back states how far its vertices stay from the crease", (): void => {
    // The fields of the case above. The whole push lays all three corners on the line x = 0.
    const surface: IRegionSurfaceQuery = {
      open: true,
      refit: (): void => {},
      signedDistance: (x: number): number => -x,
      clears: (): boolean => false,
    };
    const index: IImplicitRegionIndex = {
      gridOf: (r: number): ReturnType<IImplicitRegionIndex["gridOf"]> =>
        (x: number, _y: number, _z: number, gradient?: Float64Array): number => {
          gradient?.fill(0);
          if (gradient !== undefined) gradient[0] = r;
          return 0.5 + r * x;
        },
      surfaceFactoryOf: (): (() => IRegionSurfaceQuery) => (): IRegionSurfaceQuery => surface,
      restSurfaceOf: (): IRegionSurfaceQuery => surface,
      regionTrisOf: (): Int32Array => Int32Array.of(0, 1, 2),
      geodesicToPartner: (): null => null,
    };
    const fixed: IAutoMovieResolvedBone = bone([0, 0, 0], turn([1, 0, 0], 0));
    const field: IAutoMovieImplicitRegion = {
      bounds: [-1, -1, -1, 1, 1, 1], radius: 1, centres: [0, 0, 0], alphas: [1], betas: [0, 0, 0],
    };
    const input: Parameters<typeof prepareImplicitContact>[0] = {
      regions: [field, field],
      carriers: [0, 1],
      restBones: [fixed, fixed],
      restPositions: [-0.4, 0, 0, -0.4, 1, 0, -0.3, 0.5, 0],
      vertexRegions: [0, 0, 0],
      indices: [0, 1, 2],
      pairs: [[0, 1]],
      clearance: 0,
    };
    const project = prepareImplicitContact(input, index);
    // A corner outside the paired regions has no posed place. Neither index may ask for it.
    const joined = {
      ...input,
      restPositions: [...Array.from(input.restPositions), -0.6, 0.5, 0],
      vertexRegions: [0, 0, 0, -1],
      indices: [0, 1, 2, 1, 0, 3],
    };
    const shared = prepareImplicitRegionIndex(joined);
    const sparse = [index, { ...index, seamTriangles: shared.seamTriangles }]
      .map((reader) => prepareImplicitContact(joined, reader));
    // A face may not lose all of its depth. What a depth of 100 mm keeps shows, and what one of
    // 4 mm keeps lies below the deviation of the fields. A face without depth keeps none.
    for (const [depth, stated] of [[0.1, true], [0.004, false], [0, false], [0.1, true]] as const) {
      const places: number[] = [0.1, 0, 0, 0.1, 1, 0, 0.1 + depth, 0.5, 0];
      const { vertices, shifts, short } = project([fixed, fixed], places);
      assert.deepEqual(vertices, Int32Array.of(0, 1, 2));
      const partial = [...places, 0, 0, 0];
      Object.defineProperty(partial, 9, { get() { throw new Error("read unposed vertex"); } });
      for (const read of sparse) {
        const got = read([fixed, fixed], partial);
        assert.deepEqual(got.vertices, vertices);
        assert.deepEqual(got.shifts, shifts);
        assert.equal(got.short, short);
      }
      const left: number = Math.max(...[0, 1, 2].map((v: number): number => Math.abs(places[3 * v]! + shifts[3 * v]!)));
      if (stated) {
        assert.ok(left > DRAWN_DEVIATION, `${left}`);
        assert.ok(Math.abs(short! - left) < 1e-12, `${short} against ${left}`);
      } else {
        assert.ok(left <= DRAWN_DEVIATION, `${left}`);
        assert.equal(short, undefined);
      }
    }
  });

  test("a surface query gives the signed distance to a tetrahedron", (): void => {
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
    const prepare: (() => IRegionSurfaceQuery) | null = prepareRegionSurface(
      positions,
      Int32Array.of(0, 1, 2, 3),
      [0, 0, 0, 0],
      0,
      (_x: number, _y: number, _z: number, out: Float64Array): number => {
        out.fill(0);
        return 0;
      },
      [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3],
    );
    assert.ok(prepare);
    const surface: IRegionSurfaceQuery = prepare();
    surface.refit(positions);
    // The nearest face lies in x = 0 on both sides of it. The slanted face is
    // 0.625 / sqrt(3) = 0.36 away from the inner point.
    for (const x of [0.125, -0.125, 0.125]) {
      const distance: number = surface.signedDistance(x, 0.125, 0.125, positions);
      assert.ok(Math.abs(distance + x) <= 1e-15, `${distance} at ${x}`);
    }
  });

  test("refits shared vertices once as one tetrahedron moves and returns", (): void => {
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
    positions.push(...positions.map((p: number, i: number): number => i % 3 === 0 ? p + 4 : p));
    const faces: number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
    const create: (() => IRegionSurfaceQuery) | null = prepareRegionSurface(
      positions,
      Int32Array.of(0, 1, 2, 3, 4, 5, 6, 7),
      new Uint8Array(8),
      0,
      (_x: number, _y: number, _z: number, out: Float64Array): number => {
        out.fill(0);
        return 0;
      },
      [...faces, ...faces.map((v: number): number => v + 4)],
    );
    assert.ok(create);
    const query: IRegionSurfaceQuery = create();
    let reads: number = 0;
    const counted: number[] = new Proxy(positions, {
      get(values: number[], key: string | symbol): unknown {
        if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
        return Reflect.get(values, key);
      },
    });
    for (const x of [4, 4, 7, 2, 4]) {
      for (let i: number = 0; i < 4; ++i)
        positions[12 + 3 * i] = x + positions[3 * i]!;
      reads = 0;
      query.refit(counted);
      assert.equal(reads, positions.length);
      const fresh: IRegionSurfaceQuery = create();
      fresh.refit(positions);
      for (const px of [0.125, 4.125, x + 0.125, 12]) {
        const distance: number = query.signedDistance(px, 0.125, 0.125, positions);
        assert.ok(Object.is(distance, fresh.signedDistance(px, 0.125, 0.125, positions)));
        assert.equal(distance < 0, px === 0.125 || px === x + 0.125);
      }
    }
  });

  test("rejects the empty corners of a rotated support box", (): void => {
    const fixed: IAutoMovieResolvedBone = bone([0, 0, 0], turn([0, 0, 1], 0));
    const surface: IAutoMovieImplicitRegion = {
      centres: [0, 0, 0],
      alphas: [25],
      betas: [0, 0, 0],
      radius: 0.1,
      bounds: [-0.1, -0.1, -0.1, 0.1, 0.1, 0.1],
    };
    const plate: IAutoMovieImplicitRegion = {
      centres: [0, 0, 0.5],
      alphas: [0],
      betas: [0, 0, 1],
      radius: 0.1,
      bounds: [-0.1, -0.1, 0.4, 0.1, 0.1, 0.6],
    };
    const points: number[] = [0.06, -0.06, 0, 0.08, -0.08, 0];
    const project: ReturnType<typeof prepareImplicitContact> = prepareImplicitContact({
      regions: [surface, plate],
      carriers: [0, 1],
      restBones: [fixed, bone([0, 0, 0.5], fixed.worldRotation)],
      restPositions: points,
      vertexRegions: [0, 0],
      pairs: [[0, 1]],
      clearance: CLEARANCE,
    });
    const posed: IAutoMovieResolvedBone = bone([0, 0, 0], turn([0, 0, 1], Math.PI / 4));
    let reads: number = 0;
    const observed: ArrayLike<number> = {
      ...points,
      length: points.length,
      get 0(): number {
        ++reads;
        return points[0]!;
      },
    };
    assert.deepEqual([...project([fixed, posed], observed).vertices], [0]);
    // With no members on the plate, no interval test can use this point.
    assert.equal(reads, 1);
  });

  test("resolves a press without reading radial basis weights at pose time", (): void => {
    let reads: number = 0;
    const project: ReturnType<typeof prepareImplicitContact> = prepareImplicitContact({
      regions: apart.regions.map((region: IAutoMovieImplicitRegion): IAutoMovieImplicitRegion => ({
        ...region,
        get alphas(): number[] | Float64Array {
          ++reads;
          return region.alphas;
        },
      })),
      carriers: [0, 1],
      restBones: apart.restBones,
      restPositions: apart.restPositions,
      vertexRegions: apart.vertexRegions,
      pairs: [[0, 1]],
      clearance: CLEARANCE,
    });
    const posed: IAutoMovieResolvedBone[] = apart.pose(-0.006, 0);
    reads = 0;
    const shifts: IProjected = project(posed, apart.skin(posed));
    assert.ok(shifts.vertices.length > 0);
    assert.equal(reads, 0);
  });

  test("leaves both capsules alone at rest and while they are apart", () => {
    const project = apart.prepare();
    assert.equal(project(apart.restBones, apart.restPositions).vertices.length, 0);
    const posed: IAutoMovieResolvedBone[] = apart.pose(0.005, 0);
    assert.equal(project(posed, apart.skin(posed)).vertices.length, 0);
  });

  test("keeps a displaced vertex in the free gap between disjoint capsules", (): void => {
    const project: ReturnType<typeof prepareImplicitContact> = apart.prepare();
    for (const angle of [0, Math.PI / 4]) {
      const q: IAutoMovieQuaternion = turn([1, 0, 0], angle);
      const posed: IAutoMovieResolvedBone[] = [
        bone([0, 0, 0], q),
        bone(rotate(q, [0, 0, 0.07]), q),
      ];
      const positions: Float64Array = apart.skin(posed);
      const shift: number[] = rotate(q, [0, 0, 0.007]);
      for (let i: number = 0; i < positions.length / 2; ++i)
        positions[i] = positions[i]! + shift[i % 3]!;
      assert.equal(apart.crossings(positions), 0);
      assert.equal(project(posed, positions).vertices.length, 0);
    }
  });

  for (const [depth, angle] of [
    [0.006, 0],
    [0.012, 0.3],
  ] as const)
    test(`resolves a ${depth * 1000} mm press at ${angle} rad without a crossing`, () => {
      const posed: IAutoMovieResolvedBone[] = apart.pose(-depth, angle);
      const positions: Float64Array = apart.skin(posed);
      assert.ok(apart.crossings(positions) > 0, "the press must cross before projection");
      const projected: IProjected = apart.prepare()(posed, positions);
      assert.ok(projected.vertices.length > 0);
      assert.equal(apart.crossings(apply(positions, projected)), 0);
    });

  test("shares ordered mesh members across joints while masking unpaired regions", (): void => {
    let reads: number = 0;
    const labels: number[] = [2, -1, 0, 1, 2, 0, 1];
    const vertexRegions: number[] = labels.map((): number => 0);
    labels.forEach((label: number, v: number): void => {
      Object.defineProperty(vertexRegions, v, {
        get(): number {
          ++reads;
          return label;
        },
      });
    });
    const input: Parameters<typeof prepareImplicitRegions>[0] = {
      regions: [...apart.regions, apart.regions[0]!],
      carriers: [0, 1, 0],
      restBones: apart.restBones,
      restPositions: apart.restPositions.slice(0, 3 * labels.length),
      vertexRegions,
      pairs: [],
      clearance: CLEARANCE,
    };
    const index: IImplicitRegionIndex = prepareImplicitRegionIndex(input);
    const none: readonly Int32Array[] = prepareImplicitRegions(input, index).members;
    assert.ok(none.every((list: Int32Array): boolean => list.length === 0));
    assert.equal(reads, 0);
    const first: readonly Int32Array[] = prepareImplicitRegions(
      { ...input, pairs: [[0, 2]] }, index,
    ).members;
    assert.deepEqual(first, [Int32Array.of(2, 5), new Int32Array(), Int32Array.of(0, 4)]);
    const initialReads: number = reads;
    assert.ok(initialReads > 0 && initialReads <= 2 * labels.length);
    const second: readonly Int32Array[] = prepareImplicitRegions(
      { ...input, pairs: [[1, 2]] }, index,
    ).members;
    assert.deepEqual(second, [new Int32Array(), Int32Array.of(3, 6), Int32Array.of(0, 4)]);
    assert.equal(second[2], first[2]);
    assert.equal(reads, initialReads);
  });

  test("relaxes an indexed press over each capsule's skin without a crossing, a fold or a lost exit", (): void => {
    const input: Parameters<typeof prepareImplicitRegions>[0] = {
      regions: apart.regions,
      carriers: [0, 1],
      restBones: apart.restBones,
      restPositions: apart.restPositions,
      vertexRegions: apart.vertexRegions,
      indices: apart.indices,
      restNormals: apart.restNormals,
      pairs: [[0, 1]],
      clearance: CLEARANCE,
    };
    const index: IImplicitRegionIndex = prepareImplicitRegionIndex(input);
    const run = (projector: IImplicitProjector, posed: readonly IAutoMovieResolvedBone[], positions: ArrayLike<number>): IProjected => {
      projector.place(posed);
      return projector.project(positions);
    };
    // Compare production projection against the experimental relaxation.
    const projecting: IImplicitProjector = prepareImplicitRegions(input, index).instantiate();
    const relaxing: IImplicitProjector = prepareTestRelaxedProjector(input, index);
    assert.equal(run(relaxing, apart.restBones, apart.restPositions).vertices.length, 0);
    const presses = [
      [0.006, 0],
      [0.012, 0.3],
    ] as const;
    const first: IProjected[] = [];
    for (const [depth, angle] of presses) {
      const posed: IAutoMovieResolvedBone[] = apart.pose(-depth, angle);
      const positions: Float64Array = apart.skin(posed);
      const projected: IProjected = run(projecting, posed, positions);
      const relaxed: IProjected = run(relaxing, posed, positions);
      first.push(relaxed);
      assert.ok(relaxed.vertices.length > projected.vertices.length, `${depth} m press eased nothing`);
      const slot: Map<number, number> = new Map([...relaxed.vertices].map((v: number, at: number): [number, number] => [v, at]));
      projected.vertices.forEach((v: number, i: number): void => {
        const at: number | undefined = slot.get(v);
        assert.ok(at !== undefined, `vertex ${v} dropped`);
        const d0: Float64Array = projected.shifts.subarray(3 * i, 3 * i + 3);
        const d: Float64Array = relaxed.shifts.subarray(3 * at, 3 * at + 3);
        const length: number = Math.hypot(d0[0]!, d0[1]!, d0[2]!);
        assert.ok((d[0]! * d0[0]! + d[1]! * d0[1]! + d[2]! * d0[2]!) / length >= length - 1e-12, `vertex ${v} lost its exit`);
      });
      const before: Float64Array = apply(positions, projected);
      const after: Float64Array = apply(positions, relaxed);
      assert.equal(apart.crossings(after), 0);
      assert.equal(turnedOver(positions, before, after, apart.indices), 0);
      assert.ok(edgeStrain(positions, after, apart.indices) <= edgeStrain(positions, before, apart.indices) + 1e-12);
    }
    // Each call resets its scratch, so a replay matches a fresh projector.
    const [depth, angle] = presses[0];
    const posed: IAutoMovieResolvedBone[] = apart.pose(-depth, angle);
    const replayed: IProjected = run(relaxing, posed, apart.skin(posed));
    const fresh: IProjected = run(prepareTestRelaxedProjector(input), posed, apart.skin(posed));
    assert.deepEqual([...replayed.vertices], [...first[0]!.vertices]);
    assert.deepEqual([...replayed.shifts], [...first[0]!.shifts]);
    assert.deepEqual([...fresh.shifts], [...first[0]!.shifts]);
  });

  test("depends on the pose alone", () => {
    const target: IAutoMovieResolvedBone[] = apart.pose(-0.01, 0.2);
    const fresh: IProjected = apart.prepare()(target, apart.skin(target));
    const project = apart.prepare();
    for (const [gap, angle] of [
      [-0.004, -0.4],
      [-0.012, 0.5],
      [0.01, 0],
    ] as const) {
      const other: IAutoMovieResolvedBone[] = apart.pose(gap, angle);
      project(other, apart.skin(other));
    }
    const replayed: IProjected = project(target, apart.skin(target));
    assert.deepEqual([...replayed.vertices], [...fresh.vertices]);
    assert.deepEqual([...replayed.shifts], [...fresh.shifts]);
  });

  test("holds the rest of fields that overlap at rest and grows from it continuously", () => {
    // B rests 5 mm into A, as two regions' fields overlap around a joint.
    const joined = fixture(2 * RADIUS - 0.005);
    const project = joined.prepare();
    assert.equal(project(joined.restBones, joined.restPositions).vertices.length, 0);
    // Two equal parallel tubes meet in the plane midway between their axes. It
    // follows the upper one by half of its way, and no vertex goes farther than
    // the upper tube itself.
    for (const sink of [1e-4, 5e-5, 2.5e-5]) {
      const posed: IAutoMovieResolvedBone[] = joined.pose(-0.005 - sink, 0);
      const push: number = largest(project(posed, joined.skin(posed)));
      assert.ok(push <= sink, `${push} for ${sink}`);
    }
  });

  test("bakes in-betweens that interpolation reproduces within a millimetre", () => {
    const project = apart.prepare();
    const sample = (angle: number): IProjected => {
      const posed: IAutoMovieResolvedBone[] = apart.pose(-0.012 * angle, 0);
      return project(posed, apart.skin(posed));
    };
    const kept = bakeImplicitInBetweens({ from: 0, to: 1, tolerance: 1e-3, limit: 64, sample });
    assert.ok(kept.length >= 2);
    for (let at: number = 0; at <= 40; ++at) {
      const angle: number = at / 40;
      const high: number = Math.max(1, kept.findIndex((s): boolean => s.angle >= angle));
      const left = kept[high - 1]!;
      const right = kept[high]!;
      const share: number = (angle - left.angle) / (right.angle - left.angle);
      const blended: Map<number, number[]> = new Map();
      for (const [source, weight] of [
        [left, 1 - share],
        [right, share],
        [sample(angle), -1],
      ] as const)
        source.vertices.forEach((v: number, i: number): void => {
          const entry: number[] = blended.get(v) ?? [0, 0, 0];
          for (let k: number = 0; k < 3; ++k) entry[k] = entry[k]! + weight * source.shifts[3 * i + k]!;
          blended.set(v, entry);
        });
      for (const [v, entry] of blended) {
        const miss: number = Math.hypot(entry[0]!, entry[1]!, entry[2]!);
        assert.ok(miss <= 1e-3, `vertex ${v} at ${angle}: ${miss}`);
      }
    }
  });

  test("bakes of a hinge against a thousand even angles", () => {
    const project = apart.prepare();
    // The upper tube turns about its left end until its right end has passed the lower one.
    const poseAt = (angle: number): IAutoMovieResolvedBone[] => {
      const q: IAutoMovieQuaternion = turn([0, 1, 0], angle);
      const arm: number[] = rotate(q, [HALF, 0, 0]);
      return [apart.restBones[0]!, bone([arm[0]! - HALF, arm[1]!, 0.07 + arm[2]!], q)];
    };
    const sample = (angle: number): IProjected => {
      const posed: IAutoMovieResolvedBone[] = poseAt(angle);
      const { vertices, shifts } = project(posed, apart.skin(posed));
      return { vertices, shifts };
    };
    const full = (one: IProjected): Float64Array => apply(new Float64Array(apart.restPositions.length), one);
    const to: number = 0.3;
    // These readings define a second, piecewise linear displacement. Its
    // greatest speed follows from the largest secant, including absent vertices.
    // They do not prove a speed for the original contact projector.
    const rows: IProjected[] = Array.from({ length: 1001 }, (_, i) => sample(to * i / 1000));
    let speed = 0;
    let before = full(rows[0]!);
    for (let i = 1; i < rows.length; ++i) {
      const now = full(rows[i]!);
      for (let o = 0; o < now.length; o += 3)
        speed = Math.max(speed, Math.hypot(
          now[o]! - before[o]!, now[o + 1]! - before[o + 1]!, now[o + 2]! - before[o + 2]!,
        ) / (to * i / 1000 - to * (i - 1) / 1000));
      before = now;
    }
    assert.ok(speed > 0);
    const interpolate = (angle: number): IProjected => {
      const at = Math.min(999, Math.floor(1000 * angle / to));
      const share = (angle - to * at / 1000) / (to * (at + 1) / 1000 - to * at / 1000);
      const left = full(rows[at]!);
      const right = full(rows[at + 1]!);
      return {
        vertices: Int32Array.from({ length: left.length / 3 }, (_, v) => v),
        shifts: left.map((value, k) => value + share * (right[k]! - value)),
      };
    };
    for (const limit of [8, 64]) {
      const reads = new Set<number>();
      const kept = bakeImplicitInBetweens({
        from: 0, to, tolerance: 1e-3, limit, speed,
        sample: (angle) => {
          assert.ok(!reads.has(angle));
          reads.add(angle);
          return interpolate(angle);
        },
      });
      // Five initial reads, then four per split before the last one.
      assert.ok(reads.size <= 5 + 4 * (limit - 3) && reads.size < rows.length);
      assert.equal(kept.length, limit);
      const ends: Float64Array[] = kept.map(full);
      for (const [i, row] of rows.entries()) {
        const angle = to * i / 1000;
        const high = Math.max(1, kept.findIndex((one) => one.angle >= angle));
        const low = kept[high - 1]!;
        const share = (angle - low.angle) / (kept[high]!.angle - low.angle);
        const now = full(row);
        const bound = low.missed ?? 1e-3;
        assert.ok(bound < Infinity);
        let largest = 0;
        for (let o = 0; o < now.length; o += 3) {
          const error = (d: number) => now[d]! - (1 - share) * ends[high - 1]![d]! - share * ends[high]![d]!;
          largest = Math.max(largest, Math.hypot(error(o), error(o + 1), error(o + 2)));
        }
        assert.ok(largest <= bound, `${limit} at ${angle}: ${largest} > ${bound}`);
      }
    }
  });

  test("refuses a pair of one region and a negative clearance", () => {
    const input = {
      regions: apart.regions,
      carriers: [0, 1],
      restBones: apart.restBones,
      restPositions: apart.restPositions,
      vertexRegions: apart.vertexRegions,
    };
    assert.throws(() => prepareImplicitContact({ ...input, pairs: [[1, 1]], clearance: CLEARANCE }), /two distinct regions/);
    assert.throws(() => prepareImplicitContact({ ...input, pairs: [[0, 1]], clearance: -1 }), /nonnegative clearance/);
  });

  test("preserves a free gap beyond a partial press", (): void => {
    const project: ReturnType<typeof prepareImplicitContact> = apart.prepare();
    for (const angle of [0, Math.PI / 4]) {
      const q: IAutoMovieQuaternion = turn([1, 0, 0], angle);
      const posed: IAutoMovieResolvedBone[] = [
        bone([0, 0, 0], q),
        bone(rotate(q, [0, 0, 0.07]), q),
      ];
      const points: Float64Array = apart.skin(posed);
      const up: number[] = rotate(q, [0, 0, 1]);
      for (let k: number = 0; k < points.length / 2; k += 3) {
        const rise: number = 0.007 + 0.009 * Math.max(0, -points[k]! / HALF);
        for (let j: number = 0; j < 3; ++j)
          points[k + j] = points[k + j]! + rise * up[j]!;
      }
      assert.ok(apart.crossings(points) > 0);
      const result: IProjected = project(posed, points);
      assert.ok(result.vertices.some((v: number): boolean => points[3 * v]! < 0));
      // Positive-x ring stays 3 mm clear of the upper capsule -> 0 mm move.
      const at: number = (AROUND * (RINGS - 1) * 3) / 4 + AROUND / 4;
      assert.ok(!result.vertices.includes(at));
    }
  });

  test("closes a joined capsule cut end so the field falls below 1/2 past 20 mm outside the skin", (): void => {
    const shape = capsule();
    const count: number = shape.positions.length / 3;
    const field: IAutoMovieImplicitRegion | null = fitImplicitRegion(
      shape.positions,
      shape.normals,
      Array.from({ length: count }, (_, v: number): number => v),
      [-HALF, 0, 0, HALF, 0, 0],
      [true, true],
      60,
      0.05,
    );
    assert.ok(field !== null);
    const hermite = {
      centres: Float64Array.from(field.centres),
      alphas: Float64Array.from(field.alphas),
      betas: Float64Array.from(field.betas),
    };
    const grid = prepareImplicitGrid(field, DRAWN_DEVIATION);
    const grad: Float64Array = new Float64Array(3);
    // Cut plane is at x = -HALF + 0.05 * 2 * HALF = -0.09 m (and +0.09 m).
    // 20 mm past the capsule skin (x = ±0.12 m), across the full annular
    // cross-section, the closed field must read strictly below 1/2.
    for (const x of [-HALF - 0.02, HALF + 0.02]) {
      for (const [y, z] of [
        [0, 0],
        [RADIUS * 0.5, 0],
        [0, RADIUS * 0.5],
        [-RADIUS * 0.5, 0],
        [0, -RADIUS * 0.5],
      ] as const) {
        const raw: number = compactField(
          evaluateHermiteField(hermite, x, y, z, grad),
          field.radius,
          grad,
        );
        const sampled: number = grid(x, y, z);
        assert.ok(raw < 0.5, `raw field at (${x}, ${y}, ${z}) = ${raw}`);
        assert.ok(sampled < 0.5, `grid field at (${x}, ${y}, ${z}) = ${sampled}`);
      }
    }
  });

  test("returns the kept samples at the bake limit via worst-interval refinement", (): void => {
    function bake(curved: boolean): ReturnType<typeof bakeImplicitInBetweens> {
      const seen: Set<number> = new Set();
      return bakeImplicitInBetweens({
        from: 0,
        to: 1,
        tolerance: 1e-3,
        limit: 3,
        sample(angle: number): IProjected {
          assert.ok(!seen.has(angle), `repeat at ${angle}`);
          seen.add(angle);
          const value: number = curved
            ? 0.032 * angle * (1 - angle)
            : 0.016 * Math.min(angle, 1 - angle);
          return {
            vertices: Int32Array.of(0),
            shifts: Float64Array.of(value, 0, 0),
          };
        },
      });
    }
    for (const curved of [false, true])
      assert.deepEqual(
        bake(curved).map((kept): number => kept.angle),
        [0, 0.5, 1],
      );
  });

  test("signs a convex wedge exterior positively regardless of triangle order (Baerentzen & Aanaes 2005)", (): void => {
    // Two faces meeting along the z-axis at an acute 60-degree convex wedge,
    // outward normals pointing toward +x and ±y.
    const h: number = Math.sqrt(3) / 2;
    const positions: number[] = [
      0, 0, -1, // 0: spine bottom
      0, 0, 1,  // 1: spine top
      -0.5, h, -1, // 2: upper wing bottom
      -0.5, h, 1,  // 3: upper wing top
      -0.5, -h, -1, // 4: lower wing bottom
      -0.5, -h, 1,  // 5: lower wing top
    ];
    const trisA: number[] = [0, 1, 3, 0, 3, 2, 0, 4, 5, 0, 5, 1];
    const trisB: number[] = [0, 4, 5, 0, 5, 1, 0, 1, 3, 0, 3, 2];
    const members: Int32Array = Int32Array.from([0, 1, 2, 3, 4, 5]);
    const vr: Int32Array = new Int32Array(6);
    // Outward field gradient points inward (-x), so -grad points outward (+x).
    const restFieldGrad = (_x: number, _y: number, _z: number, out: Float64Array): number => {
      out[0] = -1;
      out[1] = 0;
      out[2] = 0;
      return 0.5;
    };
    for (const indices of [trisA, trisB]) {
      const surface = prepareRegionSurface(positions, members, vr, 0, restFieldGrad, indices)!();
      surface.refit(positions);
      // Point strictly outside the acute apex edge (behind one wing's plane,
      // outside the other): angle-weighted edge pseudonormal must sign it > 0.
      const outEdge: number = surface.signedDistance(0.05, 0.08, 0, positions);
      assert.ok(outEdge > 0, `expected positive exterior distance, got ${outEdge}`);
      // Point strictly inside the wedge must sign negative.
      const inside: number = surface.signedDistance(-0.2, 0, 0, positions);
      assert.ok(inside < 0, `expected negative interior distance, got ${inside}`);
    }
  });

  test("closes open cut-rim loops so interior queries stay negative and exterior rim queries stay positive", (): void => {
    // Open cylinder along y in [0, 0.2] with radius 0.05 (no end caps in mesh).
    const r: number = 0.05;
    const h: number = 0.2;
    const segs: number = 24;
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    for (let ring: number = 0; ring < 2; ++ring)
      for (let j: number = 0; j < segs; ++j) {
        const a: number = (2 * Math.PI * j) / segs;
        positions.push(r * Math.cos(a), ring * h, r * Math.sin(a));
        normals.push(Math.cos(a), 0, Math.sin(a));
      }
    for (let j: number = 0; j < segs; ++j) {
      const next: number = (j + 1) % segs;
      indices.push(j, j + segs, next, next, j + segs, next + segs);
    }
    const members: Int32Array = Int32Array.from({ length: 2 * segs }, (_, i) => i);
    const vr: Int32Array = new Int32Array(2 * segs);
    const restFieldGrad = (x: number, _y: number, z: number, out: Float64Array): number => {
      out[0] = -x;
      out[1] = 0;
      out[2] = -z;
      return 0.5;
    };
    const surface = prepareRegionSurface(positions, members, vr, 0, restFieldGrad, indices, normals)!();
    surface.refit(positions);
    // The tube is a prism. On its axis an opening at a distance spans a solid angle of
    // closed form, by the right spherical triangles of its half sides, and the winding
    // number is what the openings leave of the full sphere.
    const apothem: number = r * Math.cos(Math.PI / segs);
    const opening = (far: number): number =>
      2 * Math.PI - 2 * segs * Math.asin(Math.sin(Math.PI / segs) * far / Math.hypot(far, apothem));
    const expected = (winding: number, nearest: number): number => (1 - 2 * winding) * nearest;
    // The winding number is read to 1.3e-3, and the distance is scaled by twice of it.
    const near = (actual: number, exact: number, nearest: number): void =>
      assert.ok(Math.abs(actual - exact) <= 2 * 1.3e-3 * nearest, `expected ${exact} m, got ${actual}`);
    // Inside near the open end, 0.01 m from it: negative, though the rim is close.
    near(
      surface.signedDistance(0, 0.01, 0, positions),
      expected(1 - (opening(0.01) + opening(h - 0.01)) / (4 * Math.PI), apothem),
      apothem,
    );
    // Outside, 0.02 m past the open end and looking into the tube: positive.
    near(
      surface.signedDistance(0, -0.02, 0, positions),
      expected((opening(0.02) - opening(h + 0.02)) / (4 * Math.PI), Math.hypot(0.02, apothem)),
      Math.hypot(0.02, apothem),
    );
    // Radially outside near the rim no closed form is short, so every triangle is read.
    // The corner at x = 0.05 is the nearest point, 0.02 m away.
    const side = readTestSurface(positions, indices, [0.07, 0.005, 0]);
    assert.ok(Math.abs(side.nearest - 0.02) < 1e-15);
    near(surface.signedDistance(0.07, 0.005, 0, positions), side.distance, side.nearest);
  });

  test("bounds seam-connected displacement by half rest geodesic distance without tearing seam edges", (): void => {
    // Two seam-connected halves of one continuous cylinder along x in [-0.1, 0.1].
    // Region 0 owns x <= 0 (rings 0..20), region 1 owns x > 0 (rings 21..40).
    // Even if region 1 bends into region 0 with huge excess, a vertex at rest
    // geodesic distance g from the seam cannot move farther than 0.5 * g.
    const shape = capsule();
    const n: number = shape.positions.length / 3;
    const vr: Int32Array = new Int32Array(n);
    for (let v: number = 0; v < n; ++v) vr[v] = shape.positions[3 * v]! > 1e-6 ? 1 : 0;
    const restBones: IAutoMovieResolvedBone[] = [
      bone([-0.05, 0, 0], turn([0, 0, 1], 0)),
      bone([0.05, 0, 0], turn([0, 0, 1], 0)),
    ];
    const regions: IAutoMovieImplicitRegion[] = [0, 1].map((r: number): IAutoMovieImplicitRegion => {
      const members: number[] = [];
      for (let v: number = 0; v < n; ++v) if (vr[v] === r) members.push(v);
      const seg: [number, number, number, number, number, number] =
        r === 0 ? [-HALF, 0, 0, 0, 0, 0] : [0, 0, 0, HALF, 0, 0];
      const field: IAutoMovieImplicitRegion | null = fitImplicitRegion(
        shape.positions,
        shape.normals,
        members,
        seg,
        [r === 1, r === 0],
        40,
        0.05,
      );
      assert.ok(field !== null);
      return field;
    });
    const project = prepareImplicitContact({
      regions,
      carriers: [0, 1],
      restBones,
      restPositions: shape.positions,
      indices: shape.indices,
      restNormals: shape.normals,
      vertexRegions: vr,
      pairs: [[0, 1]],
      clearance: CLEARANCE,
    });
    // Fold region 1 sharply (140 deg around y) onto region 0.
    const q1: IAutoMovieQuaternion = turn([0, 1, 0], (140 * Math.PI) / 180);
    const posedBones: IAutoMovieResolvedBone[] = [
      restBones[0]!,
      bone(rotate(q1, [0.05, 0, 0]), q1),
    ];
    const posedPositions: Float64Array = Float64Array.from(shape.positions);
    for (let v: number = 0; v < n; ++v) {
      if (vr[v] !== 1) continue;
      const p: [number, number, number] = rotate(q1, [
        shape.positions[3 * v]!,
        shape.positions[3 * v + 1]!,
        shape.positions[3 * v + 2]!,
      ]);
      posedPositions[3 * v] = p[0];
      posedPositions[3 * v + 1] = p[1];
      posedPositions[3 * v + 2] = p[2];
    }
    const proj: IProjected = project(posedBones, posedPositions);
    assert.ok(proj.vertices.length > 0);
    const ringStep: number = (2 * HALF) / (RINGS - 1);
    const shiftOf: Map<number, number> = new Map();
    proj.vertices.forEach((v: number, i: number): void => {
      shiftOf.set(v, Math.hypot(proj.shifts[3 * i]!, proj.shifts[3 * i + 1]!, proj.shifts[3 * i + 2]!));
    });
    // Every vertex on the seam rings (x = 0 or x = ringStep) has rest geodesic
    // distance ringStep to the partner, so shift <= 0.5 * ringStep.
    for (let v: number = 0; v < n; ++v) {
      const x: number = shape.positions[3 * v]!;
      if (Math.abs(x) <= 1e-6 || Math.abs(x - ringStep) <= 1e-6) {
        const s: number = shiftOf.get(v) ?? 0;
        assert.ok(
          s <= 0.5 * ringStep + 1e-6,
          `seam vertex ${v} (x=${x}) shifted ${s} m > 0.5 * ringStep (${0.5 * ringStep} m)`,
        );
      }
    }
  });

  test("order-2 Fast Winding Number matches exact signed distance on a closed sphere and stays continuous across a taco-folded open cut rim", (): void => {
    // 1. Closed sphere of radius R = 0.08 m. Its flat faces lie between R c^2 and R
    // from the centre, c being the cosine of half a step along and across. So the
    // signed distance exceeds |q| - R by at most R (1 - c^2), 0.77 mm here.
    const R: number = 0.08;
    const rings: number = 16;
    const segs: number = 32;
    const sPos: number[] = [];
    const sNorm: number[] = [];
    const sIdx: number[] = [];
    for (let i: number = 0; i <= rings; ++i) {
      const th: number = (Math.PI * i) / rings;
      for (let j: number = 0; j < segs; ++j) {
        const ph: number = (2 * Math.PI * j) / segs;
        const nx: number = Math.sin(th) * Math.cos(ph);
        const ny: number = Math.cos(th);
        const nz: number = Math.sin(th) * Math.sin(ph);
        sPos.push(R * nx, R * ny, R * nz);
        sNorm.push(nx, ny, nz);
      }
    }
    for (let i: number = 0; i < rings; ++i) {
      for (let j: number = 0; j < segs; ++j) {
        const jn: number = (j + 1) % segs;
        const a: number = i * segs + j;
        const b: number = (i + 1) * segs + j;
        const c: number = (i + 1) * segs + jn;
        const d: number = i * segs + jn;
        if (i > 0) sIdx.push(a, d, c);
        if (i < rings - 1) sIdx.push(a, c, b);
      }
    }
    const sMembers: Int32Array = Int32Array.from({ length: sPos.length / 3 }, (_, k) => k);
    const sVR: Int32Array = new Int32Array(sPos.length / 3);
    const noopGrad = (_x: number, _y: number, _z: number, out: Float64Array): number => {
      out[0] = 0; out[1] = 0; out[2] = 0; return 0.5;
    };
    const closedSurf = prepareRegionSurface(sPos, sMembers, sVR, 0, noopGrad, sIdx, sNorm)!();
    assert.equal(closedSurf.open, false);
    closedSurf.refit(sPos);
    for (const [qx, qy, qz, exact] of [
      [0, 0, 0, -R],
      [0.03, -0.02, 0.01, Math.hypot(0.03, -0.02, 0.01) - R],
      [0.12, 0.04, -0.03, Math.hypot(0.12, 0.04, -0.03) - R],
    ] as const) {
      const sd: number = closedSurf.signedDistance(qx, qy, qz, sPos);
      assert.ok(
        sd - exact >= -1e-15 && sd - exact <= R * Math.sin(Math.PI / rings / 2) ** 2 + 1e-15,
        `sphere (${qx},${qy},${qz}): sd=${sd}, exact=${exact}`,
      );
    }

    // 2. Taco-folded open cylinder (models flexed knee cut rim where centroid-fan caps invert):
    //    bottom rim folded into a non-planar V-trough y = 0.04 * |x / r|.
    const r: number = 0.05;
    const h: number = 0.2;
    const cSegs: number = 24;
    const cPos: number[] = [];
    const cNorm: number[] = [];
    const cIdx: number[] = [];
    for (let ring: number = 0; ring < 2; ++ring) {
      for (let j: number = 0; j < cSegs; ++j) {
        const a: number = (2 * Math.PI * j) / cSegs;
        const x: number = r * Math.cos(a);
        const z: number = r * Math.sin(a);
        const y: number = ring === 0 ? 0.04 * Math.abs(x / r) : h;
        cPos.push(x, y, z);
        cNorm.push(Math.cos(a), 0, Math.sin(a));
      }
    }
    for (let j: number = 0; j < cSegs; ++j) {
      const next: number = (j + 1) % cSegs;
      cIdx.push(j, j + cSegs, next, next, j + cSegs, next + cSegs);
    }
    const cMembers: Int32Array = Int32Array.from({ length: 2 * cSegs }, (_, k) => k);
    const cVR: Int32Array = new Int32Array(2 * cSegs);
    const openSurf = prepareRegionSurface(cPos, cMembers, cVR, 0, noopGrad, cIdx, cNorm)!();
    assert.equal(openSurf.open, true);
    openSurf.refit(cPos);
    // The winding number is read to 1.3e-3, and the distance is scaled by twice of it.
    const checked = (y: number): number => {
      const { distance, nearest } = readTestSurface(cPos, cIdx, [0, y, 0]);
      const actual: number = openSurf.signedDistance(0, y, 0, cPos);
      assert.ok(Math.abs(actual - distance) <= 2 * 1.3e-3 * nearest, `expected ${distance} m at y=${y}, got ${actual}`);
      return actual;
    };
    assert.ok(checked(0.08) < 0, "deep inside taco cylinder must be negative");
    assert.ok(checked(-0.02) > 0, "outside taco cylinder must be positive");
    assert.equal(openSurf.clears(0, -0.1, 0, 0.02, cPos, 0.001), true, "a ball far below the cylinder is free");
    assert.equal(openSurf.clears(0, 0.1, 0, 0.002, cPos, 0.001), false, "a ball within the cylinder is not");
    assert.equal(openSurf.clears(0, 0.1, 0, 0.2, cPos, 0.001), false, "nor is one that holds it");
    // Straight through the folded cut rim in 2 mm steps. The exact distance has no cliff
    // away from the surface, so each step is held to it.
    for (let step: number = 1; step <= 50; ++step) {
      const y: number = -0.02 + 0.002 * step;
      const cur: number = checked(y);
      // A limit keeps every result below it and lets any other only stay above.
      for (const limit of [0, 0.001, 0.02, 1]) {
        const within: number = openSurf.signedDistance(0, y, 0, cPos, undefined, limit);
        assert.ok(cur < limit ? Object.is(within, cur) : within >= limit, `limit ${limit}: ${within} of ${cur}`);
      }
      // A certified ball holds no point below the limit, and the free side has such balls.
      for (const radius of [0, 0.002, 0.01])
        if (openSurf.clears(0, y, 0, radius, cPos, 0.001))
          for (const [dx, dy, dz] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const)
            assert.ok(openSurf.signedDistance(radius * dx, y + radius * dy, radius * dz, cPos) >= 0.001);
    }
  });

  test("moves no vertex of two skins that stand twice the clearance apart or farther", (): void => {
    const fixed: IAutoMovieResolvedBone = bone([0, 0, 0], turn([0, 0, 1], 0));
    const lower: IAutoMovieImplicitRegion = {
      centres: [0, 0, 0],
      alphas: [25],
      betas: [0, 0, 0],
      radius: 0.2,
      bounds: [-0.2, -0.2, -0.2, 0.2, 0.2, 0.2],
    };
    const upper: IAutoMovieImplicitRegion = {
      centres: [0, 0.1, 0],
      alphas: [25],
      betas: [0, 0, 0],
      radius: 0.2,
      bounds: [-0.2, -0.1, -0.2, 0.2, 0.3, 0.2],
    };
    const gap: number = 2 * CLEARANCE;
    // The pose is the rest pose, which moves nothing however near the skins stand.
    for (const delta of [0, 1e-6]) {
      const points: number[] = [0, 0, 0, 0, gap + delta, 0];
      const project: ReturnType<typeof prepareImplicitContact> =
        prepareImplicitContact({
          regions: [lower, upper],
          carriers: [0, 1],
          restBones: [fixed, bone([0, 0.1, 0], fixed.worldRotation)],
          restPositions: points,
          vertexRegions: [0, 1],
          pairs: [[0, 1]],
          clearance: CLEARANCE,
        });
      const projected: IProjected = project(
        [fixed, bone([0, 0.1, 0], fixed.worldRotation)],
        points,
      );
      assert.equal(projected.vertices.length, 0, `${delta} m past the gap`);
    }
  });

  test("moves no vertex when posed past twice clearance, pushes when brought inside, and replays identically after separation", (): void => {
    const project = apart.prepare();
    const fresh = apart.prepare();

    // 1. Posed at 2 * clearance + 1e-4 (clearly separated beyond rest): zero shifts.
    const clearPose: IAutoMovieResolvedBone[] = apart.pose(2 * CLEARANCE + 1e-4, 0.35 * Math.PI);
    const clearSkin: Float64Array = apart.skin(clearPose);
    assert.equal(project(clearPose, clearSkin).vertices.length, 0);

    // 2. Positive control: moved into contact (-2 mm penetration) produces nonempty outward pushes.
    const hitPose: IAutoMovieResolvedBone[] = apart.pose(-0.002, 0.35 * Math.PI);
    const hitSkin: Float64Array = apart.skin(hitPose);
    const hitResult: IProjected = project(hitPose, hitSkin);
    assert.ok(hitResult.vertices.length > 0);
    assert.ok(largest(hitResult) > 5e-4);

    // 3. Separate back beyond 2 * clearance and replay: matches a fresh projector bit-identically.
    const apartPose: IAutoMovieResolvedBone[] = apart.pose(0.02, 0.35 * Math.PI);
    const apartSkin: Float64Array = apart.skin(apartPose);
    assert.equal(project(apartPose, apartSkin).vertices.length, 0);
    const replay: IProjected = project(hitPose, hitSkin);
    const freshHit: IProjected = fresh(hitPose, hitSkin);
    assert.deepEqual(replay.vertices, freshHit.vertices);
    assert.deepEqual(replay.shifts, freshHit.shifts);
  });
});
