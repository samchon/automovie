import { AutoMovieCoreGeometry } from "@automovie/core";
import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import { shareHumanBodySkinWeights } from "../body-rig/shareHumanBodySkinWeights";
import { HUMAN_BODY_WEIGHTS_HM08 } from "./HUMAN_BODY_WEIGHTS_HM08";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { inpaintHumanBodyWeights } from "./inpaintHumanBodyWeights";
import { prepareHumanBodyWeightQuery } from "./prepareHumanBodyWeightQuery";
import { transferHumanBodyWeights } from "./transferHumanBodyWeights";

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
  const data: typeof HUMAN_BODY_WEIGHTS_HM08 = HUMAN_BODY_WEIGHTS_HM08;
  const vertices: number[] = Array.from(new Float32Array(
    Uint8Array.from(Buffer.from(data.positions, "base64")).buffer,
  ));
  const triangles: number[] = Array.from(new Uint16Array(
    Uint8Array.from(Buffer.from(data.indices, "base64")).buffer,
  ));
  // This CC0 donor row has only thigh and shin influences. Neither exists
  // in the reduced target palette. Both fixed neighbours have unit head
  // weight, so the Dirichlet minimizer is the constant one on that column.
  const [x, y, z]: number[] = vertices.slice(3 * 4584, 3 * 4585);
  const normal: number[] = AutoMovieCoreGeometry.createSignedMeshQuery({
    positions: vertices, indices: triangles, uvs: null, normals: null, skin: null,
  }, { boundary: "open" })([x!, y!, z!]).normal;
  const landmarks: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map();
  for (const joint of data.palette) landmarks.set(joint, data.landmarks[joint]!);
  const counts: Record<string, number>[] = [];
  const rows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(3);
  transferHumanBodyWeights({
    positions: [x!, y!, z!, x! + 1, y!, z!, x!, y! + 1, z!],
    normals: [...normal, 0, 0, 1, 0, 0, 1],
    indices: [0, 1, 2], coincident: Int32Array.of(0, 1, 2),
    jointPositions: landmarks, palette: ["hips", "head"],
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

test("registering HM08 onto itself reproduces every untruncated MPFB2 weight row", (): void => {
  const data: typeof HUMAN_BODY_WEIGHTS_HM08 = HUMAN_BODY_WEIGHTS_HM08;
  function raw(field: string): ArrayBuffer {
    return Uint8Array.from(Buffer.from(field, "base64")).buffer;
  }
  const positions: number[] = Array.from(new Float32Array(raw(data.positions)));
  const indices: number[] = Array.from(new Uint16Array(raw(data.indices)));
  const starts: Uint32Array = new Uint32Array(raw(data.starts));
  const slots: Uint8Array = new Uint8Array(raw(data.slots));
  const weights: Float32Array = new Float32Array(raw(data.weights));
  const landmarks: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map();
  for (const joint of data.palette) landmarks.set(joint, data.landmarks[joint]!);
  const source: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
    AutoMovieCoreGeometry.createSignedMeshQuery({positions, indices, normals:null, uvs:null, skin:null}, {boundary:"open"});
  const query: ReturnType<typeof prepareHumanBodyWeightQuery> = prepareHumanBodyWeightQuery(data, landmarks, 2);
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  assert.equal(positions.length, 13380*3);
  for (let v: number=0; v<positions.length/3; ++v) {
    const point: AutoMovieVector3Tuple = [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
    const normal: number[] = source(point).normal;
    assert.ok(query(point,[normal[0]!,normal[1]!,normal[2]!],row),`Self match rejected at vertex ${v}`);
    for (let k: number = starts[v]!; k<starts[v + 1]!; ++k) {
      const joint: AutoMovieSkinJoint = data.palette[slots[k]!]!;
      assert.ok(Math.abs((row.get(joint) ?? 0)-weights[k]!) < 1e-6,`Vertex ${v} on ${joint}`);
      row.delete(joint);
    }
    for (const weight of row.values()) assert.ok(weight<1e-6);
  }
});

/** Independent joint cube centres should register the source without displacing the fingers. */
test("HM08 registered to its mesh landmarks keeps the ring finger on its own phalanx", (): void => {
  // Centroids of joint-pelvis, joint-neck, joint-r-ankle and
  // joint-r-finger-4-2 in base.obj at MPFB2 d9648f3257. These four
  // noncoplanar points determine the identity affine transformation.
  const anchors: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map([
    ["hips", [0.01445, 0.072685, 0]],
    ["neck", [0.006805, 0.589025, 0]],
    ["rightFoot", [-0.00091, -0.744785, 0.21962]],
    ["rightRingIntermediate", [0.2461175, 0.16174, 0.481135]],
  ]);
  const data: typeof HUMAN_BODY_WEIGHTS_HM08 = HUMAN_BODY_WEIGHTS_HM08;
  const query: ReturnType<typeof prepareHumanBodyWeightQuery> =
    prepareHumanBodyWeightQuery(data, anchors, 2);
  // Raw row 2326 belongs exclusively to finger4-2.R.
  const positions: Float32Array = new Float32Array(
    Uint8Array.from(Buffer.from(data.positions, "base64")).buffer,
  );
  const start: number = 2326 * 3;
  const point: AutoMovieVector3Tuple = [positions[start]!, positions[start + 1]!, positions[start + 2]!];
  const nearest: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
    AutoMovieCoreGeometry.createSignedMeshQuery({
      positions: Array.from(positions),
      indices: Array.from(new Uint16Array(Uint8Array.from(Buffer.from(data.indices, "base64")).buffer)),
      normals: null, uvs: null, skin: null,
    }, { boundary: "open" });
  const normal: number[] = nearest(point).normal;
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  assert.ok(query(point, [normal[0]!, normal[1]!, normal[2]!], row));
  assert.ok(Math.abs((row.get("rightRingIntermediate") ?? 0) - 1) < 1e-6);
});

test("the transferred knee rows reflect across the body and reach every seam copy", (): void => {
  const data: typeof HUMAN_BODY_WEIGHTS_HM08 = HUMAN_BODY_WEIGHTS_HM08;
  const vertices: Float32Array = new Float32Array(
    Uint8Array.from(Buffer.from(data.positions, "base64")).buffer,
  );
  const triangles: Uint16Array = new Uint16Array(
    Uint8Array.from(Buffer.from(data.indices, "base64")).buffer,
  );
  const landmarks: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map();
  for (const joint of data.palette) landmarks.set(joint, data.landmarks[joint]!);
  const nearest: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
    AutoMovieCoreGeometry.createSignedMeshQuery({
      positions: Array.from(vertices),
      indices: Array.from(triangles),
      normals: null,
      uvs: null,
      skin: null,
    }, { boundary: "open" });
  // Vertex 4584 of the pinned HM08 surface has two raw influences,
  // 0.8778 on the thigh and 0.1222 on the shin.
  const knee: number[] = Array.from(vertices.slice(3 * 4584, 3 * 4585));
  const n: number[] = nearest(knee).normal;
  const binding: IHumanBodyWeightBinding = {
    positions: [...knee, ...knee, knee[0]!, knee[1]!, -knee[2]!],
    normals: [...n, ...n, n[0]!, n[1]!, -n[2]!],
    indices: [],
    coincident: Int32Array.of(0, 0, 2),
    jointPositions: landmarks,
    palette: data.palette,
    paletteIndex: new Map(data.palette.map(
      (joint: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [joint, i],
    )),
    boneIndices: new Array<number>(12).fill(0),
    weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  };
  transferHumanBodyWeights(binding);
  shareHumanBodySkinWeights({ ...binding, share(): void {} });
  const { weights, boneIndices, palette } = binding;
  assert.deepEqual(boneIndices.slice(4, 8), boneIndices.slice(0, 4));
  assert.deepEqual(weights.slice(4, 8), weights.slice(0, 4));
  for (const start of [0, 8]) {
    const side: string = start === 0 ? "right" : "left";
    assert.equal(palette[boneIndices[start]!], side + "UpperLeg");
    assert.equal(palette[boneIndices[start + 1]!], side + "LowerLeg");
    assert.ok(Math.abs(weights[start]! - 0.8778) < 1e-6);
    assert.ok(Math.abs(weights[start + 1]! - 0.1222) < 1e-6);
    assert.equal(weights[start]! + weights[start + 1]!, 1);
  }
});

/** Source face leakage cannot veto a body match or overwrite an independently bound face. */
test("the destination owns the face mask at the shoulder boundary", (): void => {
  const data: typeof HUMAN_BODY_WEIGHTS_HM08 = HUMAN_BODY_WEIGHTS_HM08;
  const positions: number[] = Array.from(new Float32Array(
    Uint8Array.from(Buffer.from(data.positions, "base64")).buffer,
  ));
  const indices: number[] = Array.from(new Uint16Array(
    Uint8Array.from(Buffer.from(data.indices, "base64")).buffer,
  ));
  const landmarks: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map();
  for (const joint of data.palette) landmarks.set(joint, data.landmarks[joint]!);
  // The source row at 1540 has 71.35% on upperChest and 0.07% on head.
  const point: number[] = positions.slice(3 * 1540, 3 * 1541);
  const normal: number[] = AutoMovieCoreGeometry.createSignedMeshQuery({
    positions, indices, uvs: null, normals: null, skin: null,
  }, { boundary: "open" })(point).normal;
  const hips: number = data.palette.indexOf("hips");
  const head: number = data.palette.indexOf("head");
  const boneIndices: number[] = [hips, 0, 0, 0, head, 0, 0, 0, hips, head, 0, 0];
  const weights: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1 - 1e-7, 1e-7, 0, 0];
  transferHumanBodyWeights({
    positions: [...point, 0, 0, 0, ...point], normals: [...normal, 0, 0, 1, ...normal],
    indices: [], coincident: Int32Array.of(0, 1, 2), jointPositions: landmarks,
    palette: data.palette,
    paletteIndex: new Map(data.palette.map(
      (bone: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [bone, i],
    )),
    boneIndices, weights,
  });
  assert.equal(data.palette[boneIndices[0]!], "upperChest");
  assert.equal(data.palette[boneIndices[4]!], "head");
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

test("flat CSR denseRowsCsr and slot sharing match Map denseRows bit-for-bit across transfer and inpainting", (): void => {
  const data: typeof HUMAN_BODY_WEIGHTS_HM08 = HUMAN_BODY_WEIGHTS_HM08;
  const vertices: Float32Array = new Float32Array(
    Uint8Array.from(Buffer.from(data.positions, "base64")).buffer,
  );
  const triangles: Uint16Array = new Uint16Array(
    Uint8Array.from(Buffer.from(data.indices, "base64")).buffer,
  );
  const landmarks: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map();
  for (const joint of data.palette) landmarks.set(joint, data.landmarks[joint]!);
  const nearest: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
    AutoMovieCoreGeometry.createSignedMeshQuery({
      positions: Array.from(vertices),
      indices: Array.from(triangles),
      normals: null,
      uvs: null,
      skin: null,
    }, { boundary: "open" });

  // Four boundary vertices (matched on HM08) plus one untrusted centre inpainted from them.
  const baseV: number = 4584;
  const k0: number[] = Array.from(vertices.slice(3 * baseV, 3 * (baseV + 1)));
  const n0: number[] = nearest(k0).normal;
  const positions: number[] = [
    k0[0]! - 0.002, k0[1]! - 0.002, k0[2]!,
    k0[0]! + 0.002, k0[1]! - 0.002, k0[2]!,
    k0[0]! + 0.002, k0[1]! + 0.002, k0[2]!,
    k0[0]! - 0.002, k0[1]! + 0.002, k0[2]!,
    k0[0]!, k0[1]!, k0[2]!,
    k0[0]!, k0[1]!, -k0[2]!,
  ];
  const normals: number[] = [
    ...n0, ...n0, ...n0, ...n0,
    // Opposite normal forces vertex 4 into inpainting.
    -n0[0]!, -n0[1]!, -n0[2]!,
    n0[0]!, n0[1]!, -n0[2]!,
  ];
  const indices: number[] = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];
  const coincident: Int32Array = Int32Array.of(0, 1, 2, 3, 4, 5);
  const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map(
    data.palette.map((joint: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [joint, i]),
  );

  const mapRows: Map<number, Map<AutoMovieSkinJoint, number>> = new Map();
  const mapBinding: IHumanBodyWeightBinding = {
    positions,
    normals,
    indices,
    coincident,
    jointPositions: landmarks,
    palette: data.palette,
    paletteIndex,
    boneIndices: new Array<number>(24).fill(0),
    weights: Array.from({ length: 6 }, (): number[] => [1, 0, 0, 0]).flat(),
    denseRows: mapRows,
  };
  transferHumanBodyWeights(mapBinding);
  const mapOutBones: number[] = new Array<number>(48);
  const mapOutWeights: number[] = new Array<number>(48);
  shareHumanBodySkinWeights({
    ...mapBinding,
    share(): void {},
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
    jointPositions: landmarks,
    palette: data.palette,
    paletteIndex,
    boneIndices: new Array<number>(24).fill(0),
    weights: Array.from({ length: 6 }, (): number[] => [1, 0, 0, 0]).flat(),
    denseRowsCsr: csrRows,
  };
  transferHumanBodyWeights(csrBinding);
  const csrOutBones: number[] = new Array<number>(48);
  const csrOutWeights: number[] = new Array<number>(48);
  shareHumanBodySkinWeights({
    ...csrBinding,
    share(): void {},
    prepareSlotShare: () => (
      _x: number,
      _y: number,
      _z: number,
      _acc: Float64Array,
      _used: Int32Array,
      _mark: Uint8Array,
      usedCount: number,
    ): number => usedCount,
    slots: 8,
    outBoneIndices: csrOutBones,
    outWeights: csrOutWeights,
  });

  assert.deepEqual(csrOutBones, mapOutBones);
  for (let i: number = 0; i < 48; ++i)
    assert.ok(Math.abs(csrOutWeights[i]! - mapOutWeights[i]!) <= 1e-14);
});

test("bilateral twins reflect weights bit-for-bit while perturbed asymmetric vertices evaluate independently", (): void => {
  const data: typeof HUMAN_BODY_WEIGHTS_HM08 = HUMAN_BODY_WEIGHTS_HM08;
  const vertices: Float32Array = new Float32Array(
    Uint8Array.from(Buffer.from(data.positions, "base64")).buffer,
  );
  const triangles: Uint16Array = new Uint16Array(
    Uint8Array.from(Buffer.from(data.indices, "base64")).buffer,
  );
  const landmarks: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map();
  for (const joint of data.palette) landmarks.set(joint, data.landmarks[joint]!);
  const nearest: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
    AutoMovieCoreGeometry.createSignedMeshQuery(
      {
        positions: Array.from(vertices),
        indices: Array.from(triangles),
        normals: null,
        uvs: null,
        skin: null,
      },
      { boundary: "open" },
    );
  const knee: number[] = Array.from(vertices.slice(3 * 4584, 3 * 4585));
  const n: number[] = nearest(knee).normal;
  const perturbed: number[] = [knee[0]! + 0.008, knee[1]!, -knee[2]!];
  const counts: Record<string, number>[] = [];
  const binding: IHumanBodyWeightBinding = {
    positions: [...knee, knee[0]!, knee[1]!, -knee[2]!, ...perturbed],
    normals: [...n, n[0]!, n[1]!, -n[2]!, n[0]!, n[1]!, -n[2]!],
    indices: [],
    coincident: Int32Array.of(0, 1, 2),
    jointPositions: landmarks,
    palette: data.palette,
    paletteIndex: new Map(
      data.palette.map(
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
  assert.equal(data.palette[binding.boneIndices[0]!], "rightUpperLeg");
  assert.equal(data.palette[binding.boneIndices[4]!], "leftUpperLeg");
  assert.equal(binding.weights[4], binding.weights[0]);
  assert.equal(binding.weights[5], binding.weights[1]);
  // Perturbed vertex evaluates independently (does not blindly copy twin weight).
  assert.equal(data.palette[binding.boneIndices[8]!], "leftUpperLeg");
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
