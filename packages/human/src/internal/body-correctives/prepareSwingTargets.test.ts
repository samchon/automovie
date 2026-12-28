import { AutoMovieGeometryMath, AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieRigJointMotion, IAutoMovieSkinRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { identifyHumanBodyRows } from "../skin-rig/identifyHumanBodyRows";
import { prepareBodyTargetPoser } from "./prepareBodyTargetPoser";
import { listSwingVertices } from "./listSwingVertices";
import { prepareSwingTargets } from "./prepareSwingTargets";

const AROUND: number = 24;
const ALONG: number = 40;
const still = { x: 0, y: 0, z: 0, w: 1 };
const at = (y: number) => ({ x: 0, y, z: 0 });

/** A boom on the top of a post of one metre. It swings about +Z by 90 degrees to both sides and about +X not at all. */
const BALL: IAutoMovieRigJointMotion = {
  type: "ball",
  axis: at(1),
  side: { x: 0, y: 0, z: 1 },
  x: { range: { least: -90, most: 90 }, rest: 0 },
  y: { range: { least: 0, most: 0 }, rest: 0 },
  twist: { range: { least: 0, most: 0 }, rest: 0 },
};
const rigOf = (motion: IAutoMovieRigJointMotion): IAutoMovieSkinRig => ({
  rig: {
    type: "rig",
    id: "crane",
    links: ["post", "boom"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [{ id: "boom", parent: "post", child: "boom", frame: { position: at(1), rotation: still }, motion }],
  },
  root: { position: at(0), rotation: still },
});

const LINES = [
  { joint: "post", pieces: [{ from: at(0), to: at(1) }] },
  { joint: "boom", pieces: [{ from: at(1), to: at(2) }] },
];

/** A sleeve of 0.3 m around both, blended from 0.6 to 1.4 m. */
function sleeve(): IAutoMovieMesh {
  const [positions, normals, indices, boneIndices, weights]: number[][] = [[], [], [], [], []];
  for (let i: number = 0; i <= ALONG; ++i)
    for (let j: number = 0; j < AROUND; ++j) {
      const angle: number = (2 * Math.PI * j) / AROUND;
      const y: number = (2 * i) / ALONG;
      const share: number = Math.min(1, Math.max(0, (y - 0.6) / 0.8));
      const x: number = AutoMovieGeometryMath.cos(angle);
      const z: number = AutoMovieGeometryMath.sin(angle);
      positions!.push(0.3 * x, y, 0.3 * z);
      normals!.push(x, 0, z);
      boneIndices!.push(0, 1);
      weights!.push(1 - share, share);
      const [a, b]: [number, number] = [AROUND * i + j, AROUND * i + ((j + 1) % AROUND)];
      if (i < ALONG) indices!.push(a, a + AROUND, b, b, a + AROUND, b + AROUND);
    }
  return {
    positions: positions!,
    normals: normals!,
    uvs: null,
    indices: indices!,
    skin: {
      joints: ["post", "boom"],
      method: "dual-quaternion",
      influences: 2,
      boneIndices: boneIndices!,
      weights: weights!,
      correctives: { moved: [], folds: [] },
    },
  };
}

test("swing support skips rigid rows except those moved by folds", (): void => {
  const mesh: IAutoMovieMesh = sleeve();
  const middle: number = AROUND * ALONG / 2;
  const folded: number = mesh.positions.length / 3 - 1;
  const support: Int32Array = listSwingVertices(mesh.skin!, [folded, 0, folded]);
  assert.ok(support.includes(middle));
  assert.equal(support[0], 0);
  assert.equal(support[support.length - 1], folded);
  assert.ok(support.length < mesh.positions.length / 6);
  assert.deepEqual(support, Int32Array.from(new Set(support)).sort((a, b) => a - b));
  const rigid: IAutoMovieMesh = { ...mesh, skin: { ...mesh.skin!, weights: [1, 0, 0, 1] } };
  assert.equal(listSwingVertices(rigid.skin!, []).length, 0);
});

test("each side of a ball has shapes that bring the skin back to its bones at their angles", (): void => {
  const mesh: IAutoMovieMesh = sleeve();
  const targets = prepareSwingTargets(mesh, rigOf(BALL), LINES, 1e-4);
  assert.deepEqual(targets.map(({ name }) => name), [
    ...["Low1", "Low2", "Low3"], ...["High1", "High2", "High3"],
  ].map((side) => `boom_swing_x${side}`));

  const { rest, place } = prepareHumanSkinPoser(rigOf(BALL));
  const hold = AutoMovieGeometrySkinning.prepareSkinHold(mesh, LINES, rest);
  targets.slice(3).forEach(({ weight, indices, positions }, i): void => {
    const [{ coordinate, curve }] = weight!.factors as [(typeof weight & object)["factors"][number]];
    assert.deepEqual(coordinate, { of: "boom", axis: "x" });
    // The weight rises from the angle before to its own and falls to the next one.
    [30 * i, 30 * (i + 1), ...(i < 2 ? [30 * (i + 2)] : [])].forEach((angle, k): void => {
      assert.ok(Math.abs(curve.points[k]!.source - angle) < 1e-9);
      assert.equal(curve.points[k]!.output, k === 1 ? 1 : 0);
    });
    const way: Float64Array = new Float64Array(mesh.positions.length);
    hold(place([{ coordinate, value: 30 * (i + 1) }]).bones, way);
    Array.from(indices!).forEach((v, n): void => {
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Math.abs(positions[3 * n + k]! - way[3 * v + k]!) < 1e-5);
    });
  });
});

test("the curve of a falling side rises in its source too", (): void => {
  for (const { weight } of prepareSwingTargets(sleeve(), rigOf(BALL), LINES, 1e-4)) {
    const sources: number[] = weight!.factors[0]!.curve.points.map(({ source }) => source);
    assert.deepEqual(sources, [...sources].sort((a, b) => a - b));
  }
});

test("a joint that turns by axes has none", (): void => {
  const axis = { id: "flexion", motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 };
  assert.deepEqual(prepareSwingTargets(sleeve(), rigOf({ type: "axes", axes: [axis] }), LINES, 1e-4), []);
});

function asymmetricSwing() {
  const base: IAutoMovieMesh = sleeve();
  const moved: number[] = [];
  for (let v: number = 0; v < base.positions.length / 3; ++v) {
    const y: number = base.positions[3 * v + 1]!;
    if (y >= 0.7 && y <= 1.3) moved.push(v);
  }
  const fold = {
    swings: [{ bone: "boom", parent: "post", axis: at(1), toward: { x: -1, y: 0, z: 0 } }],
    center: { x: -0.3, y: 1, z: 0 },
    radius: { x: 0.35, y: 0.35, z: 0.35 },
    plateau: 0.3,
    share: 0.5,
    from: 0.2,
    to: 1.2,
    passes: 4,
  };
  const mesh: IAutoMovieMesh = {
    ...base,
    skin: {
      ...base.skin!,
      correctives: { moved, folds: [fold] },
    },
  };
  const motion: IAutoMovieRigJointMotion = {
    type: "ball",
    axis: at(1),
    side: { x: 0, y: 0, z: 1 },
    x: { range: { least: -60, most: 90 }, rest: 0 },
    y: { range: { least: 0, most: 0 }, rest: 0 },
    twist: { range: { least: 0, most: 0 }, rest: 0 },
  };
  const rig: IAutoMovieSkinRig = rigOf(motion);
  return { base, mesh, rig, moved, fold };
}

test("a separate rigid triangle at a folded point cannot pin the swing", () => {
  const { mesh, rig } = asymmetricSwing();
  const v = AROUND * ALONG / 2 + AROUND / 2;
  const n = mesh.positions.length / 3;
  const extra: IAutoMovieMesh = {
    ...mesh,
    positions: [
      ...mesh.positions, mesh.positions[3 * v]!, 1, mesh.positions[3 * v + 2]!,
      -0.4, 1, 0, -0.4, 1.1, 0,
    ],
    normals: [...mesh.normals!, 0, 0, -1, 0, 0, -1, 0, 0, -1],
    indices: [...mesh.indices!, n, n + 1, n + 2],
    skin: {
      ...mesh.skin!,
      boneIndices: [...mesh.skin!.boneIndices, 0, 1, 0, 1, 0, 1],
      weights: [...mesh.skin!.weights, 1, 0, 1, 0, 1, 0],
    },
  };
  const high = (source: IAutoMovieMesh) => {
    const target = prepareSwingTargets(source, rig, LINES, 1e-4)[5]!;
    const row = Array.from(target.indices!).indexOf(v);
    assert.ok(row >= 0);
    return Array.from(target.positions).slice(3 * row, 3 * row + 3);
  };
  const separated = identifyHumanBodyRows(extra);
  const independent = high(mesh);
  assert.deepEqual(high(separated), independent);
  separated.physicalVertices!.vertices[n] = v;
  const shared = high(separated);
  assert.deepEqual(shared, high(extra));
  assert.notDeepEqual(shared, independent);
});

test("a folded swing reads the same full influence rows once for its positions and derivatives", (): void => {
  const { base, mesh, rig } = asymmetricSwing();
  function sample(source: IAutoMovieMesh) {
    const skin = source.skin!;
    const weights = Array.from(skin.weights);
    let reads = 0;
    // The bottom, rigid row lies outside both the fold and its neighbourhood.
    // Only a full traversal reads its second influence.
    Object.defineProperty(weights, 1, { get() { ++reads; return skin.weights[1]; } });
    const targets = prepareSwingTargets({ ...source, skin: { ...skin, weights } }, rig, LINES, 1e-4);
    assert.deepEqual(targets, prepareSwingTargets(source, rig, LINES, 1e-4));
    return { reads, targets };
  }
  const plain = sample(base);
  const folded = sample(mesh);
  assert.equal(folded.targets.length, 6);
  assert.deepEqual(folded.targets.map(({ weight }) => weight), plain.targets.map(({ weight }) => weight));
  assert.notDeepEqual(folded.targets[5]!.positions, plain.targets[5]!.positions);
  assert.ok(plain.reads > 0);
  assert.deepEqual([plain.reads, folded.reads], [plain.reads, plain.reads + 1]);
});

test("ball range lookup handles asymmetric ranges and compacted active folds match full-mesh offsets", (): void => {
  const { mesh, rig, moved, fold } = asymmetricSwing();
  const targets = prepareSwingTargets(mesh, rig, LINES, 1e-4);
  assert.deepEqual(targets.map(({ name }) => name), [
    "boom_swing_xLow1", "boom_swing_xLow2", "boom_swing_xLow3",
    "boom_swing_xHigh1", "boom_swing_xHigh2", "boom_swing_xHigh3",
  ]);
  // Verify exact range endpoints (-60 and +90) and full-mesh fold parity at +90.
  assert.ok(Math.abs(targets[2]!.weight!.factors[0]!.curve.points[0]!.source - (-60)) < 1e-9);
  assert.ok(Math.abs(targets[5]!.weight!.factors[0]!.curve.points[1]!.source - 90) < 1e-9);
  const { rest, place } = prepareHumanSkinPoser(rig);
  const bones = place([{ coordinate: { of: "boom", axis: "x" }, value: 90 }]).bones;
  const way: Float64Array = new Float64Array(mesh.positions.length);
  AutoMovieGeometrySkinning.prepareSkinHold(mesh, LINES, rest)(bones, way);
  const held: number[] = Array.from(way, (delta, i): number => mesh.positions[i]! + delta);
  const wideFull: Float64Array = AutoMovieGeometrySkinning.prepareSkinOffsets(
    {
      ...mesh,
      positions: held,
      skin: {
        ...mesh.skin!,
        correctives: { moved, folds: [{ ...fold, passes: Math.round(fold.passes * 2.3) }] },
      },
    },
    rest,
  )(bones);
  const usualFull: Float64Array = AutoMovieGeometrySkinning.prepareSkinOffsets(mesh, rest)(bones);
  const expected: Float64Array = new Float64Array(way.length);
  for (let i: number = 0; i < expected.length; ++i) expected[i] = way[i]! + wideFull[i]! - usualFull[i]!;
  const high3 = targets[5]!;
  Array.from(high3.indices!).forEach((v, n): void => {
    for (let k: number = 0; k < 3; ++k)
      assert.ok(Math.abs(high3.positions[3 * n + k]! - expected[3 * v + k]!) < 1e-12);
  });
});

test("resolving bordered ball endpoints never calls poser.pose", (): void => {
  const bordered: IAutoMovieRigJointMotion = {
    ...BALL,
    x: { range: { least: -180, most: 180 }, rest: 0 },
    y: { range: { least: -180, most: 180 }, rest: 0 },
    border: {
      pole: at(1),
      from: { x: 1, y: 0, z: 0 },
      rows: [
        { at: 0, most: 60 },
        { at: 90, most: 45 },
        { at: 180, most: 60 },
        { at: 270, most: 45 },
      ],
    },
  };
  const mesh: IAutoMovieMesh = sleeve();
  const rig: IAutoMovieSkinRig = rigOf(bordered);
  const prepared = prepareBodyTargetPoser(mesh, rig);
  let poseCalls: number = 0;
  let placeCalls: number = 0;
  const counted: typeof prepared = {
    ...prepared,
    poser: {
      ...prepared.poser,
      pose: (request) => {
        ++poseCalls;
        return prepared.poser.pose(request);
      },
    },
    place: (values) => {
      ++placeCalls;
      return prepared.place(values);
    },
  };
  const targets = prepareSwingTargets(mesh, rig, LINES, 1e-4, undefined, counted);
  // Four active sides (xLow, xHigh, yLow, yHigh) x 3 swing samples = 12 place calls.
  // resolveEnd must not call poser.pose at all (the old bisection made 8+ poser.pose calls here).
  assert.equal(poseCalls, 0);
  assert.equal(placeCalls, 12);
  assert.equal(targets.length, 12);
  // Verify the resolved endpoints match the border (60 deg on x, 45 deg on y) within 0.01 deg.
  const xHigh = targets.find(({ name }) => name === "boom_swing_xHigh3")!;
  const yHigh = targets.find(({ name }) => name === "boom_swing_yHigh3")!;
  assert.ok(Math.abs(xHigh.weight!.factors[0]!.curve.points[1]!.source - 60) <= 0.01);
  assert.ok(Math.abs(yHigh.weight!.factors[0]!.curve.points[1]!.source - 45) <= 0.01);
});
