import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieRigJointMotion, IAutoMovieSkinRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { identifyHumanBodyRows } from "../skin-rig/identifyHumanBodyRows";
import { pairHumanSides } from "../skin-rig/pairHumanSides";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { isMirroredSkinWeights } from "./isMirroredSkinWeights";
import { listSwingVertices } from "./listSwingVertices";
import { prepareBodyTargetPoser } from "./prepareBodyTargetPoser";
import { prepareMirroredCouplings } from "./prepareMirroredCouplings";
import { prepareSwingTargets } from "./prepareSwingTargets";

const AROUND: number = 24;
const ALONG: number = 40;
const HOLD = { halvings: 1, alone: 0.01, whole: 0.05 };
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

test("a rigid sleeve needs no swing poses even when a fold crosses it", () => {
  const { mesh, rig } = asymmetricSwing();
  const rigid = {
    ...mesh,
    skin: { ...mesh.skin!, weights: Array.from(mesh.skin!.weights, (_, i) => i % 2) },
  };
  const prepared = prepareBodyTargetPoser(rigid, rig);
  let poses = 0;
  assert.deepEqual(prepareSwingTargets(rigid, rig, LINES, 1e-4, undefined, {
    ...prepared,
    place(values) {
      ++poses;
      return prepared.place(values);
    },
  }), []);
  assert.equal(poses, 0);
});

test("each side of a ball has shapes that bring the skin back to its bones at their angles", (): void => {
  const mesh: IAutoMovieMesh = sleeve();
  const targets = prepareSwingTargets(mesh, rigOf(BALL), LINES, 1e-4);
  assert.deepEqual(targets.map(({ name }) => name), [
    ...["Low1", "Low2", "Low3"], ...["High1", "High2", "High3"],
  ].map((side) => `boom_swing_x${side}`));

  const { rest, place } = prepareHumanSkinPoser(rigOf(BALL));
  const hold = AutoMovieGeometrySkinning.prepareSkinHold(mesh, LINES, rest, HOLD);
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

test("four diagonal swing samples follow the full hold at the same angle as axial controls", () => {
  if (BALL.type !== "ball") assert.fail();
  const mesh = sleeve();
  const axis = { ...BALL, y: BALL.x };
  const base = rigOf(axis);
  const { rest, place } = prepareHumanSkinPoser(base);
  const hold = AutoMovieGeometrySkinning.prepareSkinHold(mesh, LINES, rest, HOLD);
  const swing = (x: number, y: number) => [
    { coordinate: { of: "boom", axis: "x" }, value: x },
    { coordinate: { of: "boom", axis: "y" }, value: y },
  ];
  function samples(rig: IAutoMovieSkinRig) {
    const targets = prepareSwingTargets(mesh, rig, LINES, 1e-4);
    const { poser } = prepareHumanSkinPoser(rig);
    const weights = AutoMovieGeometryRigPoseOperations.prepareShapeWeights(targets, poser);
    return (x: number, y: number) => {
      const gains = weights(poser.pose({ root: null, values: swing(x, y) }));
      const offset = new Float64Array(mesh.positions.length);
      for (const [i, target] of targets.entries()) {
        const rows = target.indices!;
        for (let j = 0; j < rows.length; ++j) for (let k = 0; k < 3; ++k)
          offset[3 * rows[j]! + k]! += gains[i]! * target.positions[3 * j + k]!;
      }
      return offset;
    };
  }
  const axial = samples(base);
  // In the original frame x turns around Z and y around X. Turning
  // the frame by 45 degrees puts both signed axes on the bisectors.
  const d = Math.SQRT1_2;
  const diagonal = samples(rigOf({ ...axis, side: { x: d, y: 0, z: d } }));
  const directions = [[1, 0], [d, d], [0, 1], [-d, d], [-1, 0], [-d, -d], [0, -1], [d, -d]] as const;
  const failures: string[] = [];
  for (const angle of [30, 60, 90, 0]) {
    const offsets = directions.map(([x, y], i) => i % 2 === 0
      ? axial(angle * x, angle * y)
      : diagonal(angle * (x + y) * d, angle * (y - x) * d));
    for (const [i, [x, y]] of directions.entries()) {
      if (angle === 0) assert.deepEqual(offsets[i], new Float64Array(mesh.positions.length));
      else assert.ok(offsets[i]!.some((value) => value !== 0), JSON.stringify({ angle, x, y }));
      // At a bisector the adjacent samples each have half the weight.
      const next = (i + 1) % directions.length;
      for (const share of [0, 0.5]) {
        const u = (1 - share) * x + share * directions[next]![0];
        const v = (1 - share) * y + share * directions[next]![1];
        const radius = Math.hypot(u, v);
        const a = angle * (u / radius), b = angle * (v / radius);
        const reference = new Float64Array(mesh.positions.length);
        hold(place(swing(a, b)).bones, reference);
        const error = (values: Float64Array) => {
          let component = 0, distance = 0;
          for (let j = 0; j < reference.length; j += 3) {
            const dx = values[j]! - reference[j]!;
            const dy = values[j + 1]! - reference[j + 1]!;
            const dz = values[j + 2]! - reference[j + 2]!;
            component = Math.max(component, Math.abs(dx), Math.abs(dy), Math.abs(dz));
            distance = Math.max(distance, Math.hypot(dx, dy, dz));
          }
          return { component, distance };
        };
        const sampled = error(offsets[i]!.map((value, j) => (1 - share) * value + share * offsets[next]![j]!));
        const separate = error(axial(a, b));
        if (!(sampled.component <= separate.component && sampled.distance <= separate.distance &&
          (share !== 0 || sampled.distance <= 1e-4)))
          failures.push(JSON.stringify({ angle, a, b, sampled, separate }));
      }
    }
  }
  assert.deepEqual(failures, []);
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
  const registered = sample(identifyHumanBodyRows(mesh));
  const plain = sample(base);
  const folded = sample(mesh);
  // A physical identity table and an already welded sleeve have the same
  // neighbourhood. Both fold widths share one full influence reader.
  assert.deepEqual(registered.targets, folded.targets);
  assert.equal(registered.reads, folded.reads);
  assert.equal(folded.targets.length, 6);
  assert.deepEqual(folded.targets.map(({ weight }) => weight), plain.targets.map(({ weight }) => weight));
  assert.notDeepEqual(folded.targets[5]!.positions, plain.targets[5]!.positions);
  assert.ok(plain.reads > 0);
  assert.deepEqual([plain.reads, folded.reads], [plain.reads, plain.reads + 1]);
});

test.each(["single", "overlap", "reversed"])("asymmetric ball ranges and compact %s folds match full-mesh offsets", (order): void => {
  const { mesh: source, rig, moved, fold } = asymmetricSwing();
  // The weaker fold continues after the stronger one runs out of passes.
  const folds = [fold];
  if (order !== "single") folds.push({ ...fold, share: fold.share / 2, passes: 2 * fold.passes });
  if (order === "reversed") folds.reverse();
  const mesh = { ...source, skin: { ...source.skin!, correctives: { moved, folds } } };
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
  AutoMovieGeometrySkinning.prepareSkinHold(mesh, LINES, rest, HOLD)(bones, way);
  const held: number[] = Array.from(way, (delta, i): number => mesh.positions[i]! + delta);
  const wideFull: Float64Array = AutoMovieGeometrySkinning.prepareSkinOffsets(
    {
      ...mesh,
      positions: held,
      skin: {
        ...mesh.skin!,
        correctives: { moved, folds: folds.map((one) => ({ ...one, passes: Math.round(one.passes * 2.3) })) },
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

test.each([false, true])("the swing graph matches an isolated fold patch with both copies moving %s", (both) => {
  const { mesh: sleeve, rig, moved, fold } = asymmetricSwing();
  const seam = AROUND * ALONG / 2 + AROUND / 2;
  const copy = sleeve.positions.length / 3;
  const indices = Array.from(sleeve.indices!);
  assert.equal(indices[6 * seam], seam);
  indices[6 * seam] = copy;
  const duplicate = (values: ArrayLike<number>, width: number) => {
    const rows = Array.from(values);
    return [...rows, ...rows.slice(width * seam, width * (seam + 1))];
  };
  const skin = sleeve.skin!;
  const active = both ? [...moved, copy] : moved;
  const mesh: IAutoMovieMesh = {
    ...sleeve, indices,
    positions: duplicate(sleeve.positions, 3), normals: duplicate(sleeve.normals!, 3),
    physicalVertices: {
      sources: [{ domain: "sleeve", id: 0, count: copy }],
      vertices: Array.from({ length: copy + 1 }, (_, i) => i === copy ? seam : i),
    },
    skin: {
      ...skin, weights: duplicate(skin.weights, 2), boneIndices: duplicate(skin.boneIndices, 2),
      correctives: { moved: active, folds: [fold] },
    },
  };
  const target = prepareSwingTargets(mesh, rig, LINES, 1e-4)[5]!;
  const { rest, place } = prepareHumanSkinPoser(rig);
  const bones = place([{ coordinate: { of: "boom", axis: "x" }, value: 90 }]).bones;
  const hold = new Float64Array(mesh.positions.length);
  AutoMovieGeometrySkinning.prepareSkinHold(mesh, LINES, rest, HOLD)(bones, hold);

  // Build a separate graph from just the strip and its two fixed
  // neighbouring rings. Keep the copies joined by source identity.
  const first = moved[0]! - AROUND, end = moved.at(-1)! + AROUND + 1;
  const rows = [...Array.from({ length: end - first }, (_, i) => first + i), copy];
  const local = (v: number) => v === copy ? rows.length - 1 : v - first;
  const gather = (values: ArrayLike<number>, width: number) =>
    rows.flatMap((v) => Array.from({ length: width }, (_, k) => values[width * v + k]!));
  const patch: IAutoMovieMesh = {
    positions: gather(mesh.positions, 3), normals: gather(mesh.normals!, 3), uvs: null,
    indices: indices.slice(6 * first, 6 * (end - AROUND)).map(local),
    physicalVertices: { sources: mesh.physicalVertices!.sources, vertices: rows.map((v) => v === copy ? seam : v) },
    skin: {
      ...skin, weights: gather(mesh.skin!.weights, 2), boneIndices: gather(mesh.skin!.boneIndices, 2),
      correctives: { moved: active.map(local), folds: [fold] },
    },
  };
  assert.ok(patch.indices!.length < indices.length);
  const ordinary = AutoMovieGeometrySkinning.prepareSkinOffsets(patch, rest)(bones);
  const wide = AutoMovieGeometrySkinning.prepareSkinOffsets({
    ...patch,
    positions: gather(Array.from(hold, (x, i) => mesh.positions[i]! + x), 3),
    skin: {
      ...patch.skin!,
      correctives: { moved: active.map(local), folds: [{ ...fold, passes: Math.round(2.3 * fold.passes) }] },
    },
  }, rest)(bones);
  const requested = Array.from(target.indices!);
  assert.ok(requested.includes(seam) && requested.includes(copy));
  for (const [i, v] of requested.entries()) {
    if (v !== copy && (v < first || v >= end)) continue;
    for (let k = 0; k < 3; ++k) {
      const j = 3 * local(v) + k;
      const expected = hold[3 * v + k]! + wide[j]! - ordinary[j]!;
      assert.ok(Math.abs(target.positions[3 * i + k]! - expected) < 1e-12, `row ${v} axis ${k}`);
    }
  }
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

/**
 * Two cranes that mirror each other across the sagittal plane, and a reader of their swing targets
 * that counts the poses. Each fold presses one boom. Each pair of `spares` adds a rigid link to both
 * booms and a fold that it drives away from the skin.
 */
function cranes(folded: boolean, spares: number = 0) {
  const base: IAutoMovieMesh = sleeve();
  const offset: number = base.positions.length / 3;
  const shiftZ: number = 0.6;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [...base.indices!];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v < offset; ++v) {
    positions.push(base.positions[3 * v]!, base.positions[3 * v + 1]!, base.positions[3 * v + 2]! + shiftZ);
    normals.push(base.normals![3 * v]!, base.normals![3 * v + 1]!, base.normals![3 * v + 2]!);
    boneIndices.push(0, 1);
    weights.push(base.skin!.weights[2 * v]!, base.skin!.weights[2 * v + 1]!);
  }
  for (let v: number = 0; v < offset; ++v) {
    positions.push(base.positions[3 * v]!, base.positions[3 * v + 1]!, -(base.positions[3 * v + 2]! + shiftZ));
    normals.push(base.normals![3 * v]!, base.normals![3 * v + 1]!, -base.normals![3 * v + 2]!);
    boneIndices.push(2, 3);
    weights.push(base.skin!.weights[2 * v]!, base.skin!.weights[2 * v + 1]!);
  }
  for (let i: number = 0; i < base.indices!.length; i += 3)
    indices.push(offset + base.indices![i]!, offset + base.indices![i + 2]!, offset + base.indices![i + 1]!);
  const sides = [["left", 1], ["right", -1]] as const;
  const { moved, fold } = asymmetricSwing();
  const folds = !folded ? [] : sides.flatMap(([side, sign]) => [
    {
      ...fold, center: { ...fold.center, z: sign * shiftZ },
      swings: [{ ...fold.swings[0]!, bone: side + "Boom", parent: side + "Post" }],
    },
    ...Array.from({ length: spares }, (_, i) => ({
      ...fold, center: { x: 2 + i, y: 1, z: sign * shiftZ },
      swings: [{ ...fold.swings[0]!, bone: `${side}Spare${i}`, parent: side + "Boom" }],
    })),
  ]);
  const bothMesh: IAutoMovieMesh = {
    positions, normals, uvs: null, indices,
    skin: {
      joints: ["leftPost", "leftBoom", "rightPost", "rightBoom"],
      method: "dual-quaternion",
      influences: 2,
      boneIndices,
      weights,
      correctives: { moved: folded ? [...moved, ...moved.map((v) => v + offset)] : [], folds },
    },
  };
  const leftBall: IAutoMovieRigJointMotion = {
    type: "ball",
    axis: at(1),
    side: { x: 0, y: 0, z: 1 },
    x: { range: { least: -60, most: 90 }, rest: 0 },
    y: { range: { least: -30, most: 75 }, rest: 0 },
    twist: { range: { least: 0, most: 0 }, rest: 0 },
  };
  const rightBall: IAutoMovieRigJointMotion = {
    type: "ball",
    axis: at(1),
    side: { x: 0, y: 0, z: 1 },
    x: { range: { least: -60, most: 90 }, rest: 0 },
    y: { range: { least: -75, most: 30 }, rest: 0 },
    twist: { range: { least: 0, most: 0 }, rest: 0 },
  };
  const bothRig: IAutoMovieSkinRig = {
    rig: {
      type: "rig",
      id: "bothCranes",
      links: ["root", ...sides.flatMap(([side]) => [
        side + "Post", side + "Boom", ...Array.from({ length: spares }, (_, i) => `${side}Spare${i}`),
      ])].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        { id: "leftPost", parent: "root", child: "leftPost", frame: { position: { x: 0, y: 0, z: shiftZ }, rotation: still }, motion: { type: "axes", axes: [] } },
        { id: "leftBoom", parent: "leftPost", child: "leftBoom", frame: { position: at(1), rotation: still }, motion: leftBall },
        { id: "rightPost", parent: "root", child: "rightPost", frame: { position: { x: 0, y: 0, z: -shiftZ }, rotation: still }, motion: { type: "axes", axes: [] } },
        { id: "rightBoom", parent: "rightPost", child: "rightBoom", frame: { position: at(1), rotation: still }, motion: rightBall },
        ...sides.flatMap(([side]) => Array.from({ length: spares }, (_, i) => ({
          id: `${side}Spare${i}`, parent: side + "Boom", child: `${side}Spare${i}`,
          frame: { position: at(1), rotation: still }, motion: { type: "axes" as const, axes: [] },
        }))),
      ],
    },
    root: { position: at(0), rotation: still },
  };
  const bothLines = [
    { joint: "leftPost", pieces: [{ from: { x: 0, y: 0, z: shiftZ }, to: { x: 0, y: 1, z: shiftZ } }] },
    { joint: "leftBoom", pieces: [{ from: { x: 0, y: 1, z: shiftZ }, to: { x: 0, y: 2, z: shiftZ } }] },
    { joint: "rightPost", pieces: [{ from: { x: 0, y: 0, z: -shiftZ }, to: { x: 0, y: 1, z: -shiftZ } }] },
    { joint: "rightBoom", pieces: [{ from: { x: 0, y: 1, z: -shiftZ }, to: { x: 0, y: 2, z: -shiftZ } }] },
  ];
  const partners: Int32Array = pairHumanSides(positions, indices);
  const read = (p?: Int32Array, own: typeof folds = folds) => {
    const mesh: IAutoMovieMesh = {
      ...bothMesh, skin: { ...bothMesh.skin!, correctives: { ...bothMesh.skin!.correctives!, folds: own } },
    };
    const prepared = prepareBodyTargetPoser(mesh, bothRig);
    let places: number = 0;
    const targets = prepareSwingTargets(mesh, bothRig, bothLines, 1e-4, undefined, {
      ...prepared,
      place(values) {
        ++places;
        return prepared.place(values);
      },
    }, p);
    return { places, targets };
  };
  return { folds, partners, read };
}

/** Require the same named targets within the rounding of a reflection. */
function requireSameTargets(mirrored: ReturnType<typeof prepareSwingTargets>, direct: typeof mirrored): void {
  assert.deepEqual(mirrored.map(({ name }) => name), direct.map(({ name }) => name));
  for (const [k, target] of direct.entries()) {
    assert.deepEqual(mirrored[k]!.indices, target.indices);
    assert.deepEqual(mirrored[k]!.weight, target.weight);
    for (let i: number = 0; i < target.positions.length; ++i)
      assert.ok(Math.abs(mirrored[k]!.positions[i]! - target.positions[i]!) < 1e-7);
    for (let i: number = 0; i < target.normals!.length; ++i)
      assert.ok(Math.abs(mirrored[k]!.normals![i]! - target.normals![i]!) < 1e-5);
  }
}

test("a pair of folds mirrors its swings until one side presses the skin differently", (): void => {
  const { folds, partners, read } = cranes(true);
  const direct = read();
  assert.equal(direct.places, 24);
  assert.notDeepEqual(direct.targets.map(({ positions }) => positions),
    cranes(false).read().targets.map(({ positions }) => positions));
  const mirrored = read(partners);
  assert.equal(mirrored.places, 12);
  requireSameTargets(mirrored.targets, direct.targets);
  // The skin and rig still mirror each other, and only the right fold presses less.
  const edited = [folds[0]!, { ...folds[1]!, share: 0.2 }];
  const apart = read(undefined, edited);
  assert.notDeepEqual(apart.targets.map(({ positions }) => positions), direct.targets.map(({ positions }) => positions));
  const guarded = read(partners, edited);
  assert.equal(guarded.places, 24);
  assert.deepEqual(guarded.targets, apart.targets);
  assert.deepEqual(read(partners).targets, mirrored.targets);
});

test("matching mirrored folds reads each further pair of folds equally often", (): void => {
  const count = (spares: number): number => {
    const { folds, partners, read } = cranes(true, spares);
    let reads: number = 0;
    const counted = folds.map((fold) => new Proxy(fold, {
      get(data, key) {
        ++reads;
        return Reflect.get(data, key);
      },
    }));
    assert.equal(read(partners, counted).places, 12);
    return reads;
  };
  const [four, eight, sixteen] = [4, 8, 16].map(count) as [number, number, number];
  assert.ok(sixteen - eight <= 2 * (eight - four), `${four}, ${eight} and ${sixteen} reads`);
});

test("mirrors symmetric left and right ball swing targets in half the poses", (): void => {
  const { partners, read } = cranes(false);
  const unmirrored = read();
  const mirrored = read(partners);
  // Positive control: 24 poses without partners (2 balls x 4 directions x 3 steps), 12 with partners.
  assert.equal(unmirrored.places, 24);
  assert.equal(mirrored.places, 12);
  requireSameTargets(mirrored.targets, unmirrored.targets);
});

for (const count of [16, 32])
  test(`folded swings index ${count} unrelated links only once per fold reader on a hint miss`, (): void => {
    const { mesh, rig } = asymmetricSwing();
    const prepared = prepareBodyTargetPoser(mesh, rig);
    function sample(reverse: boolean) {
      let reads: number = 0;
      let poses: number = 0;
      const targets = prepareSwingTargets(mesh, rig, LINES, 1e-4, undefined, {
        ...prepared,
        place(values) {
          ++poses;
          const placed = prepared.place(values);
          const bones = placed.bones.slice();
          if (reverse) bones.reverse();
          for (let i: number = 0; i < count; ++i)
            bones.push({
              ...placed.bones[0]!,
              get bone(): string {
                ++reads;
                return `spare${i}`;
              },
            });
          return { ...placed, bones };
        },
      });
      return { targets, reads, poses };
    }
    const ordered = sample(false);
    const reversed = sample(true);
    assert.equal(ordered.poses, 6);
    assert.equal(reversed.poses, ordered.poses);
    assert.deepEqual(reversed.targets, ordered.targets);
    // Both fold widths use the same joint angles for a pose.
    assert.equal(reversed.reads - ordered.reads, count * ordered.poses);
  });

test.each([4, 8] as const)("checks each of %i skin slots once per side and rejects one-way pairs", (stride) => {
  const pairs = Int32Array.of(1, 0, 3, 2);
  const indices = Array.from({ length: 4 * stride }, (_, i) => {
    const side = Math.floor(i / stride) % 2;
    // Split the two influences over different slots on the opposite side.
    return 2 * side + ((i + side) % 2);
  });
  const values = indices.map((_, i) => (i < 2 * stride ? 1 / stride : i % stride < 2 ? 0.5 : 0));
  const skin: NonNullable<IAutoMovieMesh["skin"]> = {
    method: "dual-quaternion", influences: stride,
    joints: ["leftFoot", "leftToes", "rightFoot", "rightToes"],
    boneIndices: indices, weights: values,
  };
  const counted = (rows: number[]) => {
    const reads = new Uint32Array(rows.length);
    return { reads, rows: new Proxy(rows, {
      get(data, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads[Number(key)]!;
        return Reflect.get(data, key);
      },
    }) };
  };
  const slots = counted(indices), weights = counted(values);
  assert.ok(isMirroredSkinWeights({ ...skin, boneIndices: slots.rows, weights: weights.rows }, pairs, [0, 2]));
  assert.ok(weights.reads.every((n) => n <= 1), weights.reads.join(","));
  assert.ok(slots.reads.every((n, i) => n <= (values[i]! > 0 ? 1 : 0)), slots.reads.join(","));
  assert.equal(isMirroredSkinWeights(skin, Int32Array.of(1, 2, 3, 2), [0]), false);
  const changed = values.slice();
  changed[3 * stride] = 0.75;
  changed[3 * stride + 1] = 0.25;
  assert.equal(isMirroredSkinWeights({ ...skin, weights: changed }, pairs, [0, 2]), false);
  assert.ok(isMirroredSkinWeights(skin, pairs, [0, 2]));
});

test("a midline row mirrors its own carriers and only reads each weight once", () => {
  const pairs = Int32Array.of(0);
  const skin = {
    joints: ["hips", "leftFoot", "rightFoot"],
    boneIndices: Uint16Array.of(0, 1, 2, 1),
    weights: [0.5, 0.125, 0.25, 0.125],
  };
  let reads = 0;
  const weights = new Proxy(skin.weights, {
    get(rows, key) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(rows, key);
    },
  });
  assert.ok(isMirroredSkinWeights({ ...skin, weights }, pairs, [0]));
  assert.equal(reads, skin.weights.length);
  assert.equal(isMirroredSkinWeights({ ...skin, weights: [0.5, 0.125, 0.375, 0] }, pairs, [0]), false);
  assert.equal(isMirroredSkinWeights({ ...skin, joints: ["hips", "leftFoot", "rightHand"] }, pairs, [0]), false);
});

test("isMirroredSkinWeights aggregates duplicate bone slots on mirrored rows", (): void => {
  const skin: IAutoMovieMesh["skin"] = {
    joints: ["leftFoot", "leftToes", "rightFoot", "rightToes"],
    method: "dual-quaternion",
    influences: 4,
    // Vertex 0 (left) and vertex 1 (right) each split the carrier bone across 3 slots.
    boneIndices: [
      1, 1, 0, 1,
      3, 3, 2, 3,
    ],
    weights: [
      0.998, 0.001, 0.0005, 0.0005,
      0.998, 0.001, 0.0005, 0.0005,
    ],
    correctives: { moved: [], folds: [] },
  };
  const partners: Int32Array = new Int32Array([1, 0]);
  assert.equal(isMirroredSkinWeights(skin, partners, [0, 1]), true);
  // Negative control: asymmetric aggregate total must still be rejected.
  const asymmetric: IAutoMovieMesh["skin"] = {
    ...skin,
    weights: [
      0.998, 0.001, 0.0005, 0.0005,
      0.900, 0.001, 0.0985, 0.0005,
    ],
  };
  assert.equal(isMirroredSkinWeights(asymmetric, partners, [0, 1]), false);
});

test("prepareMirroredCouplings negates swing coupling from.z under sagittal reflection", (): void => {
  const swingOf = (
    id: string,
    ball: string,
    follower: string,
    z: number,
  ) => ({
    type: "swing" as const,
    id,
    ball,
    from: { x: 0, y: -1, z },
    follower: { of: follower, axis: "elevation" },
    rows: [
      { angle: 0, follower: 0 },
      { angle: 90, follower: 20 },
    ],
  });
  const mirrored = prepareMirroredCouplings([
    swingOf("leftShoulderElevation", "leftUpperArm", "leftShoulder", 1e-12),
    swingOf("rightShoulderElevation", "rightUpperArm", "rightShoulder", -1e-12),
  ]);
  assert.equal(mirrored("leftUpperArm", "rightUpperArm"), true);
  assert.equal(mirrored("leftShoulder", "rightShoulder"), true);
  // Negative control: same-sign non-zero from.z is not a sagittal mirror.
  const unmirrored = prepareMirroredCouplings([
    swingOf("leftShoulderElevation", "leftUpperArm", "leftShoulder", 0.25),
    swingOf("rightShoulderElevation", "rightUpperArm", "rightShoulder", 0.25),
  ]);
  assert.equal(unmirrored("leftUpperArm", "rightUpperArm"), false);
});
