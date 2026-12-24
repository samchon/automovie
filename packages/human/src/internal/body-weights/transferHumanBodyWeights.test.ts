import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import { HUMAN_BODY_WEIGHTS_SOMA } from "./HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import type { IHumanBodyWeightSlotScratch } from "./IHumanBodyWeightSlotScratch";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { decodeHumanBodyWeightSource } from "./decodeHumanBodyWeightSource";
import { packHumanBodySkinWeights } from "./packHumanBodySkinWeights";
import { prepareHumanBodyWeightSlotQuery } from "./prepareHumanBodyWeightSlotQuery";
import { registerHumanBodyTemplate } from "./registerHumanBodyTemplate";
import { transferHumanBodyWeights } from "./transferHumanBodyWeights";

const SOURCE: ReturnType<typeof decodeHumanBodyWeightSource> =
  decodeHumanBodyWeightSource(HUMAN_BODY_WEIGHTS_SOMA);
const { palette: PALETTE } = HUMAN_BODY_WEIGHTS_SOMA;
const VERTEX_COUNT: number = SOURCE.positions.length / 3;
const NORMALS: Float64Array = measureNormals();

/** The template's own rest places, which register it onto itself. */
const LANDMARKS: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map(
  Object.entries(HUMAN_BODY_WEIGHTS_SOMA.landmarks) as [
    AutoMovieSkinJoint,
    AutoMovieVector3Tuple,
  ][],
);

type Row = Map<AutoMovieSkinJoint, number>;

/** A template vertex's untruncated row. */
function rowOf(vertex: number): Row {
  const row: Row = new Map();
  for (let k: number = SOURCE.starts[vertex]!; k < SOURCE.starts[vertex + 1]!; ++k)
    row.set(PALETTE[SOURCE.slots[k]!]!, SOURCE.weights[k]!);
  return row;
}

/** The first template vertex on the right whose row satisfies a predicate. */
function findVertex(predicate: (row: Row) => boolean): number {
  for (let v: number = 0; v < VERTEX_COUNT; ++v)
    if (SOURCE.positions[3 * v + 2]! > 0.01 && predicate(rowOf(v))) return v;
  throw new Error("No template vertex has such a row.");
}

function pointOf(vertex: number): AutoMovieVector3Tuple {
  return [0, 1, 2].map(
    (k: number): number => SOURCE.positions[3 * vertex + k]!,
  ) as AutoMovieVector3Tuple;
}

function normalOf(vertex: number): AutoMovieVector3Tuple {
  return [0, 1, 2].map(
    (k: number): number => NORMALS[3 * vertex + k]!,
  ) as AutoMovieVector3Tuple;
}

/** The template's area-weighted vertex normals, not normalized. */
function measureNormals(): Float64Array {
  const out: Float64Array = new Float64Array(SOURCE.positions.length);
  for (let t: number = 0; t < SOURCE.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k: number): number => 3 * SOURCE.indices[t + k]!) as [number, number, number];
    const edge = (to: number, k: number): number =>
      SOURCE.positions[to + (k % 3)]! - SOURCE.positions[a + (k % 3)]!;
    for (let k: number = 0; k < 3; ++k)
      for (const corner of [a, b, c])
        out[corner + k]! +=
          edge(b, k + 1) * edge(c, k + 2) - edge(b, k + 2) * edge(c, k + 1);
  }
  return out;
}

/** A vertex of the right knee on exactly one thigh and one shin helper, unequally. */
const KNEE: number = findVertex((row: Row): boolean => {
  const entries: [AutoMovieSkinJoint, number][] = [...row];
  return (
    entries.length === 2 &&
    entries.some(([joint]): boolean => joint.startsWith("rightUpperLeg")) &&
    entries.some(([joint]): boolean => joint.startsWith("rightLowerLeg")) &&
    Math.abs(entries[0]![1] - entries[1]![1]) > 0.2
  );
});

function mirrored(joint: AutoMovieSkinJoint): AutoMovieSkinJoint {
  return joint.replace(/^right/, "left") as AutoMovieSkinJoint;
}

/** Unanchored vertices over the template's palette. */
function bind(
  points: readonly AutoMovieVector3Tuple[],
  normals: readonly AutoMovieVector3Tuple[],
  overrides: Partial<IHumanBodyWeightBinding> = {},
): IHumanBodyWeightBinding {
  const count: number = points.length;
  return {
    positions: points.flat(),
    normals: normals.flat(),
    indices: [],
    coincident: Int32Array.from({ length: count }, (_: unknown, v: number): number => v),
    jointPositions: LANDMARKS,
    palette: PALETTE,
    paletteIndex: new Map(PALETTE.map(
      (joint: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [joint, i],
    )),
    boneIndices: new Array<number>(4 * count).fill(0),
    weights: new Array<number>(4 * count).fill(0),
    rows: createHumanBodyWeightDenseRows(count),
    ...overrides,
  };
}

function read({ rows, palette }: IHumanBodyWeightBinding, vertex: number): Row {
  const row: Row = new Map();
  const from: number = rows.starts[vertex]!;
  assert.ok(from >= 0, `Vertex ${vertex} has no row`);
  for (let k: number = from; k < from + rows.counts[vertex]!; ++k)
    row.set(palette[rows.slots[k]!]!, rows.weights[k]!);
  return row;
}

/** Compare two rows to the round-off of binary32 template weights. */
function assertRow(actual: ReadonlyMap<AutoMovieSkinJoint, number>, expected: Row, label: string): void {
  for (const joint of new Set([...actual.keys(), ...expected.keys()])) {
    const difference: number = Math.abs((actual.get(joint) ?? 0) - (expected.get(joint) ?? 0));
    assert.ok(difference < 1e-6, `${label} on ${joint} differs by ${difference}`);
  }
}

const mirror = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x, y, -z];

test("an entirely anchored skin requires no registration or bounds scan", (): void => {
  const positions: number[] = [0, 0, 0];
  let reads: number = 0;
  Object.defineProperty(positions, 0, { get(): number { ++reads; return 0; } });
  const input: IHumanBodyWeightBinding = bind([[0, 0, 0]], [[0, 0, 1]], {
    positions,
    jointPositions: new Map(),
    weights: [1, 0, 0, 0],
  });
  transferHumanBodyWeights(input, (): never => assert.fail("no step may run"));
  assert.equal(reads, 0);
  assert.equal(input.rows.length, 0);
});

test("a skin without a joint of the template's weights is refused", (): void => {
  assert.throws(
    (): void => {
      transferHumanBodyWeights(bind([pointOf(KNEE)], [normalOf(KNEE)], {
        palette: ["hips"],
        paletteIndex: new Map([["hips", 0]]),
      }));
    },
    /no joint for the body weights/,
  );
});

test("registering the template onto itself reproduces every untruncated body row", (): void => {
  const query: ReturnType<typeof prepareHumanBodyWeightSlotQuery> =
    prepareHumanBodyWeightSlotQuery(
      registerHumanBodyTemplate(HUMAN_BODY_WEIGHTS_SOMA, LANDMARKS),
      0.1,
    );
  const scratch: IHumanBodyWeightSlotScratch = {
    values: new Float64Array(PALETTE.length),
    used: new Int32Array(PALETTE.length),
    count: 0,
  };
  let checked: number = 0;
  for (let v: number = 0; v < VERTEX_COUNT; ++v) {
    const expected: Row = rowOf(v);
    // The template nests its eyes, teeth and lips, where one place has
    // several surfaces.
    if (expected.has("head")) continue;
    ++checked;
    assert.ok(query(pointOf(v), normalOf(v), scratch), `Self match rejected at vertex ${v}`);
    const actual: Row = new Map();
    for (let i: number = 0; i < scratch.count; ++i)
      actual.set(PALETTE[scratch.used[i]!]!, scratch.values[scratch.used[i]!]!);
    assertRow(actual, expected, `Vertex ${v}`);
  }
  assert.ok(checked > 12_000);
});

test("four noncoplanar anchors keep the ring finger on its own phalanx", (): void => {
  // Four noncoplanar fixed points determine the identity affine transformation.
  const vertex: number = findVertex(
    (row: Row): boolean => (row.get("rightRingIntermediate") ?? 0) > 0.5,
  );
  const input: IHumanBodyWeightBinding = bind([pointOf(vertex), [0, 0, 0]], [normalOf(vertex), [0, 0, 1]], {
    jointPositions: new Map(
      (["hips", "neck", "rightFoot", "rightRingIntermediate"] as const).map(
        (joint): [AutoMovieSkinJoint, AutoMovieVector3Tuple] => [joint, LANDMARKS.get(joint)!],
      ),
    ),
    weights: [0, 0, 0, 0, 1, 0, 0, 0],
  });
  transferHumanBodyWeights(input);
  assertRow(read(input, 0), rowOf(vertex), "The phalanx");
});

test("the transferred knee rows reflect across the body and reach every seam copy", (): void => {
  const knee: AutoMovieVector3Tuple = pointOf(KNEE);
  const normal: AutoMovieVector3Tuple = normalOf(KNEE);
  const input: IHumanBodyWeightBinding = bind(
    [knee, knee, mirror(knee)],
    [normal, normal, mirror(normal)],
    { coincident: Int32Array.of(0, 0, 2) },
  );
  transferHumanBodyWeights(input);
  assert.equal(input.rows.starts[1], -1);
  const right: Row = read(input, 0);
  assertRow(right, rowOf(KNEE), "The right knee");
  assertRow(
    read(input, 2),
    new Map([...right].map(([joint, weight]): [AutoMovieSkinJoint, number] => [mirrored(joint), weight])),
    "The left knee",
  );
  const boneIndices: number[] = [];
  const weights: number[] = [];
  packHumanBodySkinWeights({
    ...input,
    boneIndices: Array.from(input.boneIndices),
    weights: Array.from(input.weights),
    slots: 8,
    outBoneIndices: boneIndices,
    outWeights: weights,
  });
  assert.deepEqual(boneIndices.slice(8, 16), boneIndices.slice(0, 8));
  assert.deepEqual(weights.slice(8, 16), weights.slice(0, 8));
});

test("a vertex beside its twin's place is evaluated on its own", (): void => {
  const knee: AutoMovieVector3Tuple = pointOf(KNEE);
  const normal: AutoMovieVector3Tuple = mirror(normalOf(KNEE));
  const moved: AutoMovieVector3Tuple = [knee[0] + 0.008, knee[1], -knee[2]];
  // The anchored third point widens the bounds, and with them the limit.
  const input: IHumanBodyWeightBinding = bind(
    [mirror(knee), moved, [0, 2, 0]],
    [normal, normal, [0, 1, 0]],
    { weights: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0] },
  );
  transferHumanBodyWeights(input);
  assert.notDeepEqual(read(input, 1), read(input, 0));
  for (const joint of read(input, 1).keys()) assert.match(joint, /^left(Upper|Lower)Leg/);
});

test("a triangle without area changes no weight", (): void => {
  const ring: number[] = [];
  const indices: number[] = [];
  for (let t: number = 0; t < SOURCE.indices.length; t += 3) {
    const corners: number[] = SOURCE.indices.slice(t, t + 3);
    if (!corners.includes(KNEE)) continue;
    for (const corner of corners) {
      if (!ring.includes(corner)) ring.push(corner);
      indices.push(ring.indexOf(corner));
    }
  }
  const knee: number = ring.indexOf(KNEE);
  const [x, y, z]: AutoMovieVector3Tuple = pointOf(KNEE);
  // The twin is welded to the knee or lies on the very same place unwelded.
  for (const [off, welded] of [[5e-6, true], [0, false]] as const) {
    const points: AutoMovieVector3Tuple[] = [...ring.map(pointOf), [x + off, y, z], [0, 2, 0]];
    const run = (triangles: number[]): Row[] => {
      const input: IHumanBodyWeightBinding = bind(points, [...ring.map(normalOf), normalOf(KNEE), [0, 1, 0]], {
        coincident: Int32Array.from(points, (_, v) => (welded && v === ring.length ? knee : v)),
        indices: triangles,
        weights: [...new Array<number>(4 * (ring.length + 1)).fill(0), 1, 0, 0, 0],
      });
      transferHumanBodyWeights(input);
      return ring.map((_, v) => read(input, v));
    };
    assert.deepEqual(run([...indices, knee, ring.length, knee ? 0 : 1]), run(indices));
  }
});

test("a midline vertex takes both halves equally", (): void => {
  const pelvis: number = findVertex((row: Row): boolean => (row.get("hips") ?? 0) > 0.9);
  const [x, y]: AutoMovieVector3Tuple = pointOf(pelvis);
  const normal: AutoMovieVector3Tuple = normalOf(pelvis);
  const input: IHumanBodyWeightBinding = bind(
    [[x, y, 0], [0, 2, 0]],
    [[normal[0], normal[1], 0], [0, 1, 0]],
    { weights: [0, 0, 0, 0, 1, 0, 0, 0] },
  );
  transferHumanBodyWeights(input);
  const row: Row = read(input, 0);
  for (const [joint, weight] of row)
    if (joint.startsWith("right")) assert.equal(row.get(mirrored(joint)), weight);
});

test("the neck takes the template's share of the head and an anchored row stays", (): void => {
  const vertex: number = findVertex((row: Row): boolean => {
    const share: number = row.get("head") ?? 0;
    return share > 0 && share < 0.3 && (row.get("neck") ?? 0) > 0.5;
  });
  const weights: number[] = [0, 0, 0, 0, 1, 0, 0, 0];
  const boneIndices: number[] = [0, 0, 0, 0, PALETTE.indexOf("head"), 0, 0, 0];
  const input: IHumanBodyWeightBinding = bind(
    [pointOf(vertex), [0, 0, 0]],
    [normalOf(vertex), [0, 0, 1]],
    { boneIndices, weights },
  );
  transferHumanBodyWeights(input);
  assertRow(read(input, 0), rowOf(vertex), "The neck");
  assert.equal(input.rows.starts[1], -1);
  assert.deepEqual(weights, [0, 0, 0, 0, 1, 0, 0, 0]);
});

test("a vertex turned away from the template is filled from its matched neighbours", (): void => {
  // The knee vertex and the triangles about it, on the template's own surface.
  const ring: number[] = [KNEE];
  const indices: number[] = [];
  for (let t: number = 0; t < SOURCE.indices.length; t += 3) {
    const corners: number[] = SOURCE.indices.slice(t, t + 3);
    if (!corners.includes(KNEE)) continue;
    for (const corner of corners) {
      if (!ring.includes(corner)) ring.push(corner);
      indices.push(ring.indexOf(corner));
    }
  }
  const counts: Readonly<Record<string, number>>[] = [];
  const input: IHumanBodyWeightBinding = bind(
    [...ring.map(pointOf), [0, 2, 0]],
    [
      normalOf(KNEE).map((k: number): number => -k) as AutoMovieVector3Tuple,
      ...ring.slice(1).map(normalOf),
      [0, 1, 0],
    ],
    {
      indices,
      weights: [...new Array<number>(4 * ring.length).fill(0), 1, 0, 0, 0],
    },
  );
  transferHumanBodyWeights(input, (entry: IHumanSkinSubStageProfile): void => {
    if (entry.subStage === "vertexQuery") counts.push(entry.counts!);
  });
  assert.equal(counts.length, 1);
  assert.equal(counts[0]!.matchedVertices, ring.length - 1);
  assert.equal(counts[0]!.missingVertices, 1);
  // Each filled and smoothed share lies between its neighbours' shares.
  const filled: Row = read(input, 0);
  const near: Row[] = ring
    .slice(1)
    .map((_: number, i: number): Row => read(input, i + 1));
  let sum: number = 0;
  for (const [joint, weight] of filled) {
    sum += weight;
    const shares: number[] = near.map((row: Row): number => row.get(joint) ?? 0);
    assert.ok(weight >= Math.min(...shares) - 1e-3 && weight <= Math.max(...shares) + 1e-3, joint);
  }
  assert.ok(Math.abs(sum - 1) < 1e-12);
});
