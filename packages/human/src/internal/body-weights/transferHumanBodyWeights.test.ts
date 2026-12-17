import { AutoMovieCoreGeometry } from "@automovie/core";
import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import { HUMAN_BODY_WEIGHTS_SOMA } from "./HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { decodeHumanBodyWeightSource } from "./decodeHumanBodyWeightSource";
import { inpaintHumanBodyWeights } from "./inpaintHumanBodyWeights";
import { packHumanBodySkinWeights } from "./packHumanBodySkinWeights";
import { prepareHumanBodyWeightQuery } from "./prepareHumanBodyWeightQuery";
import { transferHumanBodyWeights } from "./transferHumanBodyWeights";

const SOURCE: ReturnType<typeof decodeHumanBodyWeightSource> =
  decodeHumanBodyWeightSource(HUMAN_BODY_WEIGHTS_SOMA);
const { palette: PALETTE } = HUMAN_BODY_WEIGHTS_SOMA;
const VERTEX_COUNT: number = SOURCE.positions.length / 3;

/** The template's own rest places, which register it onto itself. */
const LANDMARKS: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map(
  Object.entries(HUMAN_BODY_WEIGHTS_SOMA.landmarks) as [
    AutoMovieSkinJoint,
    AutoMovieVector3Tuple,
  ][],
);

/** A template vertex's untruncated row. */
function rowOf(vertex: number): Map<AutoMovieSkinJoint, number> {
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  for (let k: number = SOURCE.starts[vertex]!; k < SOURCE.starts[vertex + 1]!; ++k)
    row.set(PALETTE[SOURCE.slots[k]!]!, SOURCE.weights[k]!);
  return row;
}

/** The first template vertex on the right whose row satisfies a predicate. */
function findVertex(
  predicate: (row: ReadonlyMap<AutoMovieSkinJoint, number>) => boolean,
): number {
  for (let v: number = 0; v < VERTEX_COUNT; ++v)
    if (SOURCE.positions[3 * v + 2]! > 0.01 && predicate(rowOf(v))) return v;
  throw new Error("No template vertex has such a row.");
}

function pointOf(vertex: number): AutoMovieVector3Tuple {
  return [
    SOURCE.positions[3 * vertex]!,
    SOURCE.positions[3 * vertex + 1]!,
    SOURCE.positions[3 * vertex + 2]!,
  ];
}

const NEAREST: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
  AutoMovieCoreGeometry.createSignedMeshQuery({
    positions: Array.from(SOURCE.positions),
    indices: SOURCE.indices,
    normals: null,
    uvs: null,
    skin: null,
  }, { boundary: "open" });

function normalOf(vertex: number): AutoMovieVector3Tuple {
  const [x, y, z]: number[] = NEAREST(pointOf(vertex)).normal;
  return [x!, y!, z!];
}

/** A vertex of the right knee on exactly one thigh and one shin helper, unequally. */
const KNEE: number = findVertex((row): boolean => {
  const entries: [AutoMovieSkinJoint, number][] = [...row];
  return (
    entries.length === 2 &&
    entries.some(([joint]): boolean => joint.startsWith("rightUpperLeg")) &&
    entries.some(([joint]): boolean => joint.startsWith("rightLowerLeg")) &&
    Math.abs(entries[0]![1] - entries[1]![1]) > 0.2
  );
});
/** Its two influences, the larger first. */
const KNEE_ROW: readonly (readonly [AutoMovieSkinJoint, number])[] = [
  ...rowOf(KNEE),
].sort((a, b): number => b[1] - a[1]);

function mirrored(joint: AutoMovieSkinJoint): AutoMovieSkinJoint {
  return joint.replace(/^right/, "left") as AutoMovieSkinJoint;
}

test("an entirely locked region requires no donor registration or bounds scan", (): void => {
  const positions: number[] = [0, 0, 0];
  let reads: number = 0;
  Object.defineProperty(positions, 0, { get(): number { ++reads; return 0; } });
  const weights: number[] = [1, 0, 0, 0];
  const phases: string[] = [];
  transferHumanBodyWeights({
    positions, weights, indices: [], normals: [], coincident: Int32Array.of(0),
    jointPositions: new Map(), palette: ["head"], paletteIndex: new Map([["head", 0]]),
    boneIndices: [0, 0, 0, 0],
  }, undefined, (entry: IHumanSkinSubStageProfile): void => {
    phases.push(entry.subStage);
  });
  assert.equal(reads, 0);
  assert.equal(weights[0], 1);
  assert.deepEqual(phases, ["vertexQuery"]);
});

test("a donor with no mapped joint remains free in the boundary solve", (): void => {
  // This donor row has only thigh and shin influences. Neither exists
  // in the reduced target palette. Both fixed neighbours have unit head
  // weight, so the Dirichlet minimizer is the constant one on that column.
  const [x, y, z]: AutoMovieVector3Tuple = pointOf(KNEE);
  const normal: AutoMovieVector3Tuple = normalOf(KNEE);
  const counts: Record<string, number>[] = [];
  const rows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(3);
  transferHumanBodyWeights({
    positions: [x, y, z, x + 1, y, z, x, y + 1, z],
    normals: [...normal, 0, 0, 1, 0, 0, 1],
    indices: [0, 1, 2], coincident: Int32Array.of(0, 1, 2),
    jointPositions: LANDMARKS, palette: ["hips", "head"],
    paletteIndex: new Map([["hips", 0], ["head", 1]]),
    boneIndices: [0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    denseRowsCsr: rows,
  }, undefined, (entry: IHumanSkinSubStageProfile): void => {
    if (entry.subStage === "vertexQuery" && entry.counts) counts.push(entry.counts);
  });
  assert.equal(counts[0]!.kdSampleCalls, 1);
  assert.equal(counts[0]!.missingVertices, 1);
  assert.equal(counts[0]!.matchedVertices, 0);
  assert.equal(rows.counts[0], 1);
  assert.equal(rows.slots[rows.starts[0]!], 1);
  assert.equal(rows.weights[rows.starts[0]!], 1);
});

test("registering the template onto itself reproduces every untruncated body row", (): void => {
  const query: ReturnType<typeof prepareHumanBodyWeightQuery> =
    prepareHumanBodyWeightQuery(HUMAN_BODY_WEIGHTS_SOMA, LANDMARKS, 2);
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  let checked: number = 0;
  for (let v: number = 0; v < VERTEX_COUNT; ++v) {
    const expected: Map<AutoMovieSkinJoint, number> = rowOf(v);
    // The face is bound on its own. The template nests its eyes, teeth and
    // lips, where one place has several surfaces.
    if (expected.has("head")) continue;
    ++checked;
    assert.ok(query(pointOf(v), normalOf(v), row), `Self match rejected at vertex ${v}`);
    for (const [joint, weight] of expected) {
      assert.ok(Math.abs((row.get(joint) ?? 0) - weight) < 1e-6, `Vertex ${v} on ${joint}`);
      row.delete(joint);
    }
    for (const weight of row.values()) assert.ok(weight < 1e-6);
  }
  assert.ok(checked > 12_000);
});

test("four noncoplanar anchors keep the ring finger on its own phalanx", (): void => {
  // Four noncoplanar fixed points determine the identity affine transformation.
  const anchors: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map(
    (["hips", "neck", "rightFoot", "rightRingIntermediate"] as const).map(
      (joint): [AutoMovieSkinJoint, AutoMovieVector3Tuple] => [joint, LANDMARKS.get(joint)!],
    ),
  );
  const query: ReturnType<typeof prepareHumanBodyWeightQuery> =
    prepareHumanBodyWeightQuery(HUMAN_BODY_WEIGHTS_SOMA, anchors, 2);
  const vertex: number = findVertex(
    (row): boolean => (row.get("rightRingIntermediate") ?? 0) > 0.5,
  );
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  assert.ok(query(pointOf(vertex), normalOf(vertex), row));
  for (const [joint, weight] of rowOf(vertex))
    assert.ok(Math.abs((row.get(joint) ?? 0) - weight) < 1e-6, joint);
});

test("the transferred knee rows reflect across the body and reach every seam copy", (): void => {
  const knee: AutoMovieVector3Tuple = pointOf(KNEE);
  const n: AutoMovieVector3Tuple = normalOf(KNEE);
  const binding: IHumanBodyWeightBinding = {
    positions: [...knee, ...knee, knee[0], knee[1], -knee[2]],
    normals: [...n, ...n, n[0], n[1], -n[2]],
    indices: [],
    coincident: Int32Array.of(0, 0, 2),
    jointPositions: LANDMARKS,
    palette: PALETTE,
    paletteIndex: new Map(PALETTE.map(
      (joint: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [joint, i],
    )),
    boneIndices: new Array<number>(12).fill(0),
    weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  };
  transferHumanBodyWeights(binding);
  packHumanBodySkinWeights(binding);
  const { weights, boneIndices, palette } = binding;
  assert.deepEqual(boneIndices.slice(4, 8), boneIndices.slice(0, 4));
  assert.deepEqual(weights.slice(4, 8), weights.slice(0, 4));
  for (const start of [0, 8]) {
    KNEE_ROW.forEach(([joint, weight], k: number): void => {
      assert.equal(
        palette[boneIndices[start + k]!],
        start === 0 ? joint : mirrored(joint),
      );
      assert.ok(Math.abs(weights[start + k]! - weight) < 1e-6);
    });
    assert.equal(weights[start]! + weights[start + 1]!, 1);
  }
});

/** Source face leakage cannot veto a body match or overwrite an independently bound face. */
test("the destination owns the face mask at the neck boundary", (): void => {
  // A neck row of the source with a minor share on the head.
  const vertex: number = findVertex((row): boolean => {
    const share: number = row.get("head") ?? 0;
    return share > 0 && share < 0.3 && (row.get("neck") ?? 0) > 0.5;
  });
  const point: AutoMovieVector3Tuple = pointOf(vertex);
  const normal: AutoMovieVector3Tuple = normalOf(vertex);
  const hips: number = PALETTE.indexOf("hips");
  const head: number = PALETTE.indexOf("head");
  const boneIndices: number[] = [hips, 0, 0, 0, head, 0, 0, 0, hips, head, 0, 0];
  const weights: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1 - 1e-7, 1e-7, 0, 0];
  transferHumanBodyWeights({
    positions: [...point, 0, 0, 0, ...point], normals: [...normal, 0, 0, 1, ...normal],
    indices: [], coincident: Int32Array.of(0, 1, 2), jointPositions: LANDMARKS,
    palette: PALETTE,
    paletteIndex: new Map(PALETTE.map(
      (bone: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [bone, i],
    )),
    boneIndices, weights,
  });
  assert.equal(PALETTE[boneIndices[0]!], "neck");
  for (let k: number = 0; k < 4; ++k)
    assert.ok(boneIndices[k] !== head || weights[k] === 0);
  assert.equal(PALETTE[boneIndices[4]!], "head");
  assert.equal(weights[4], 1);
  // A vanishing destination head influence must also approach the body row.
  assert.equal(boneIndices[8], boneIndices[0]);
  assert.ok(Math.abs(weights[8]! - weights[0]!) < 1e-6);
});

test("inpainting fades both influences tied for the last slot", (): void => {
  const weights: number[] = [];
  const boneIndices: number[] = [];
  // Equal boundary conductance puts 0.1 on each shoulder. The three
  // remaining influences have positive excess above that common cutoff.
  for (let i: number = 0; i < 4; ++i) {
    weights.push(0.3, 0.3, 0.2, 0.2);
    boneIndices.push(0, 1, 2, 3 + i % 2);
  }
  inpaintHumanBodyWeights({
    positions: [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, 0, 0, 0],
    indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
    normals: [], jointPositions: new Map(), coincident: Int32Array.of(0, 1, 2, 3, 4),
    palette: ["hips", "spine", "chest", "leftShoulder", "rightShoulder"],
    paletteIndex: new Map([["hips", 0], ["spine", 1], ["chest", 2], ["leftShoulder", 3], ["rightShoulder", 4]]),
    boneIndices, weights,
  }, [4]);
  assert.ok(Math.abs(weights[16]! - 0.4) < 1e-12);
  assert.ok(Math.abs(weights[18]! - 0.2) < 1e-12);
  assert.equal(weights[19], 0);
});

test("inpainting an untrusted centre respects reflection, fixed rows and partition of unity", (): void => {
  const positions: number[] = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, 0, 0, 0];
  const weights: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  const boneIndices: number[] = [0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const fixed: number[] = boneIndices.slice(0, 16);
  inpaintHumanBodyWeights({
    positions, normals:[], indices:[0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
    jointPositions:new Map(), coincident:Int32Array.of(0, 1, 2, 3, 4),
    palette:["leftUpperLeg", "rightUpperLeg"],
    paletteIndex:new Map([["leftUpperLeg", 0], ["rightUpperLeg", 1]]),
    weights, boneIndices,
  }, [4]);
  assert.deepEqual(boneIndices.slice(0, 16), fixed);
  assert.deepEqual(new Set(boneIndices.slice(16, 18)), new Set([0, 1]));
  for (const weight of weights.slice(16, 18)) assert.ok(Math.abs(weight-0.5)<1e-8);
  assert.deepEqual(weights.slice(18), [0, 0]);
});

/** Reflection in the centre of a thin interior edge exchanges the two boundary influences. */
test("inpainting a thin symmetric patch preserves the two distinct centre rows", (): void => {
  const half: number = 0.01;
  const gap: number = 1e-7;
  const weights: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  const boneIndices: number[] = [0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  inpaintHumanBodyWeights({
    positions: [
      -half, -half, 0, half, -half, 0, half, half, 0, -half, half, 0,
      -gap, 0, 0, gap, 0, 0,
    ],
    indices: [0, 1, 4, 1, 5, 4, 1, 2, 5, 2, 3, 5, 3, 4, 5, 3, 0, 4],
    normals: [],
    jointPositions: new Map(),
    coincident: Int32Array.of(0, 1, 2, 3, 4, 5),
    palette: ["leftUpperLeg", "rightUpperLeg"],
    paletteIndex: new Map([["leftUpperLeg", 0], ["rightUpperLeg", 1]]),
    boneIndices,
    weights,
  }, [4, 5]);
  assert.equal(boneIndices[16], 0);
  assert.equal(boneIndices[20], 1);
  // A rotation of half a turn leaves the triangulation unchanged. Compare
  // like influences to the precision of a stored float skin weight.
  for (const k of [0, 1])
    assert.ok(Math.abs(weights[16 + k]! - weights[20 + k]!) < 2 ** -24);
  assert.ok(weights[16]! > 0.5 && weights[16]! < 1);
});

test("flat CSR denseRowsCsr matches Map denseRows bit-for-bit across transfer, inpainting and packing", (): void => {
  // Four matched boundary vertices plus one untrusted centre inpainted from them.
  const k0: AutoMovieVector3Tuple = pointOf(KNEE);
  const n0: AutoMovieVector3Tuple = normalOf(KNEE);
  const positions: number[] = [
    k0[0] - 0.002, k0[1] - 0.002, k0[2],
    k0[0] + 0.002, k0[1] - 0.002, k0[2],
    k0[0] + 0.002, k0[1] + 0.002, k0[2],
    k0[0] - 0.002, k0[1] + 0.002, k0[2],
    k0[0], k0[1], k0[2],
    k0[0], k0[1], -k0[2],
  ];
  const normals: number[] = [
    ...n0, ...n0, ...n0, ...n0,
    // Opposite normal forces vertex 4 into inpainting.
    -n0[0], -n0[1], -n0[2],
    n0[0], n0[1], -n0[2],
  ];
  const indices: number[] = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];
  const coincident: Int32Array = Int32Array.of(0, 1, 2, 3, 4, 5);
  const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map(
    PALETTE.map((joint: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [joint, i]),
  );

  const mapRows: Map<number, Map<AutoMovieSkinJoint, number>> = new Map();
  const mapBinding: IHumanBodyWeightBinding = {
    positions,
    normals,
    indices,
    coincident,
    jointPositions: LANDMARKS,
    palette: PALETTE,
    paletteIndex,
    boneIndices: new Array<number>(24).fill(0),
    weights: Array.from({ length: 6 }, (): number[] => [1, 0, 0, 0]).flat(),
    denseRows: mapRows,
  };
  transferHumanBodyWeights(mapBinding);
  const mapOutBones: number[] = new Array<number>(48);
  const mapOutWeights: number[] = new Array<number>(48);
  packHumanBodySkinWeights({
    ...mapBinding,
    slots: 8,
    outBoneIndices: mapOutBones,
    outWeights: mapOutWeights,
  });

  const csrRows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(6);
  const csrBinding: IHumanBodyWeightBinding = {
    positions,
    normals,
    indices,
    coincident,
    jointPositions: LANDMARKS,
    palette: PALETTE,
    paletteIndex,
    boneIndices: new Array<number>(24).fill(0),
    weights: Array.from({ length: 6 }, (): number[] => [1, 0, 0, 0]).flat(),
    denseRowsCsr: csrRows,
  };
  transferHumanBodyWeights(csrBinding);
  const csrOutBones: number[] = new Array<number>(48);
  const csrOutWeights: number[] = new Array<number>(48);
  packHumanBodySkinWeights({
    ...csrBinding,
    slots: 8,
    outBoneIndices: csrOutBones,
    outWeights: csrOutWeights,
  });

  assert.deepEqual(csrOutBones, mapOutBones);
  for (let i: number = 0; i < 48; ++i)
    assert.ok(Math.abs(csrOutWeights[i]! - mapOutWeights[i]!) <= 1e-14);
});

test("bilateral twins reflect weights bit-for-bit while perturbed asymmetric vertices evaluate independently", (): void => {
  const knee: AutoMovieVector3Tuple = pointOf(KNEE);
  const n: AutoMovieVector3Tuple = normalOf(KNEE);
  const perturbed: AutoMovieVector3Tuple = [knee[0] + 0.008, knee[1], -knee[2]];
  const counts: Record<string, number>[] = [];
  const binding: IHumanBodyWeightBinding = {
    positions: [...knee, knee[0], knee[1], -knee[2], ...perturbed],
    normals: [...n, n[0], n[1], -n[2], n[0], n[1], -n[2]],
    indices: [],
    coincident: Int32Array.of(0, 1, 2),
    jointPositions: LANDMARKS,
    palette: PALETTE,
    paletteIndex: new Map(
      PALETTE.map(
        (joint: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [
          joint,
          i,
        ],
      ),
    ),
    boneIndices: new Array<number>(12).fill(0),
    weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  };
  transferHumanBodyWeights(
    binding,
    undefined,
    (entry: IHumanSkinSubStageProfile): void => {
      if (entry.subStage === "vertexQuery" && entry.counts !== undefined)
        counts.push(entry.counts);
    },
  );
  assert.equal(counts.length, 1);
  assert.equal(counts[0]!.signedMeshCalls, 3);
  // Exact left twin matches right knee with reflected joint names bit-for-bit.
  assert.equal(PALETTE[binding.boneIndices[0]!], KNEE_ROW[0]![0]);
  assert.equal(PALETTE[binding.boneIndices[4]!], mirrored(KNEE_ROW[0]![0]));
  assert.equal(binding.weights[4], binding.weights[0]);
  assert.equal(binding.weights[5], binding.weights[1]);
  // Perturbed vertex evaluates independently (does not blindly copy twin weight).
  assert.match(PALETTE[binding.boneIndices[8]!]!, /^left(Upper|Lower)Leg/);
  assert.ok(
    binding.weights[8] !== binding.weights[4] ||
      binding.weights[9] !== binding.weights[5],
  );
});

test("work-count guard: inpaintHumanBodyWeights keeps 2-ring active set, triplets, and factor edges invariant to unrelated mesh growth", (): void => {
  function countInpaint(extraTriangles: number): Record<string, number> {
    const positions: number[] = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, 0, 0, 0];
    const indices: number[] = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];
    const weights: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
    const boneIndices: number[] = [0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    let nextV: number = 5;
    for (let t: number = 0; t < extraTriangles; ++t) {
      const ox: number = 20 + t * 3;
      positions.push(ox, 0, 0, ox + 1, 0, 0, ox, 1, 0);
      indices.push(nextV, nextV + 1, nextV + 2);
      for (let k: number = 0; k < 3; ++k) {
        weights.push(1, 0, 0, 0);
        boneIndices.push(0, 0, 0, 0);
      }
      nextV += 3;
    }
    const coincident: Int32Array = Int32Array.from(
      { length: nextV },
      (_: unknown, i: number): number => i,
    );
    let counts: Record<string, number> | undefined;
    inpaintHumanBodyWeights(
      {
        positions,
        normals: [],
        indices,
        jointPositions: new Map(),
        coincident,
        palette: ["leftUpperLeg", "rightUpperLeg"],
        paletteIndex: new Map([
          ["leftUpperLeg", 0],
          ["rightUpperLeg", 1],
        ]),
        weights,
        boneIndices,
      },
      [4],
      (entry: IHumanSkinSubStageProfile): void => {
        if (entry.subStage === "inpaint" && entry.counts !== undefined)
          counts = entry.counts;
      },
    );
    assert.ok(counts !== undefined);
    return counts;
  }

  const base: Record<string, number> = countInpaint(0);
  const withUnrelated: Record<string, number> = countInpaint(120);
  assert.equal(base.activeVertices, 5);
  assert.deepEqual(withUnrelated, base);
});
