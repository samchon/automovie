import { AutoMovieGeometryMath, AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieMeshMorphTarget, IAutoMovieRigJointMotion, IAutoMovieSkinRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pairHumanSides } from "../skin-rig/pairHumanSides";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { assertMirroredTargets } from "../test/skin-rig/assertMirroredTargets";
import { prepareBodyTargetPoser } from "./prepareBodyTargetPoser";
import { prepareOpeningTargets } from "./prepareOpeningTargets";

const still = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number, y: number) => ({ x, y, z: 0 });
/** Bend in which the limb is bound, degrees, and the length of each of its bones. */
const BOUND: number = 45;
const LENGTH: number = 0.25;
const [SIN, COS]: readonly [number, number] = [AutoMovieGeometryMath.sin(BOUND * Math.PI / 180), AutoMovieGeometryMath.cos(BOUND * Math.PI / 180)];
/** The front lies 50 mm before the bones and the back 38 behind them. */
const [FRONT, BACK]: readonly [number, number] = [0.05, 0.038];
const [AROUND, ALONG]: readonly [number, number] = [24, 20];

const LINES = [
  { joint: "upper", pieces: [{ from: at(0, LENGTH), to: at(0, 0) }] },
  { joint: "lower", pieces: [{ from: at(0, 0), to: at(LENGTH * SIN, -LENGTH * COS) }] },
];
const hinge = (least: number, most: number, aside: boolean = false): IAutoMovieRigJointMotion => ({
  type: "axes",
  axes: (aside ? ["flexion", "abduction"] : ["flexion"]).map((id) =>
    ({ id, motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, range: { least, most }, rest: id === "flexion" ? BOUND : 0 })),
});
const rigOf = (motion: IAutoMovieRigJointMotion): IAutoMovieSkinRig => ({
  rig: {
    type: "rig", id: "limb",
    links: ["upper", "lower"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [{ id: "lower", parent: "upper", child: "lower", frame: { position: at(0, 0), rotation: still }, motion }],
  },
  root: { position: at(0, 0), rotation: still },
});

/** A tube round both bones, bound at the bend, whose shares pass over 50 mm on each side of the crease. The rows run down it. */
function tube(): IAutoMovieMesh {
  const [positions, normals, indices, boneIndices, weights]: number[][] = [[], [], [], [], []];
  for (let i: number = -ALONG; i <= ALONG; ++i)
    for (let j: number = 0; j < AROUND; ++j) {
      const angle: number = 2 * Math.PI * j / AROUND;
      const ahead: number = (FRONT - BACK) / 2 + (FRONT + BACK) / 2 * AutoMovieGeometryMath.cos(angle);
      // Both halves end at the plane that halves the bend, so the front is short and the back long.
      const crease: number = ahead * AutoMovieGeometryMath.tan(BOUND * Math.PI / 360);
      const way: number = crease + (LENGTH - crease) * Math.abs(i) / ALONG;
      const [x, y]: [number, number] = i < 0 ? [ahead, way] : [ahead * COS + way * SIN, ahead * SIN - way * COS];
      positions!.push(x, y, 0.044 * AutoMovieGeometryMath.sin(angle));
      normals!.push(AutoMovieGeometryMath.cos(angle) * (i < 0 ? 1 : COS), AutoMovieGeometryMath.cos(angle) * (i < 0 ? 0 : SIN), AutoMovieGeometryMath.sin(angle));
      boneIndices!.push(0, 1);
      const share: number = Math.min(1, Math.max(0, 0.5 + Math.sign(i) * way / 0.1));
      weights!.push(1 - share, share);
      const [a, b]: [number, number] = [AROUND * (i + ALONG) + j, AROUND * (i + ALONG) + (j + 1) % AROUND];
      if (i < ALONG) indices!.push(a, b, a + AROUND, b, b + AROUND, a + AROUND);
    }
  return {
    positions: positions!, normals: normals!, uvs: null, indices: indices!,
    skin: {
      joints: ["upper", "lower"], method: "dual-quaternion", influences: 2, boneIndices: boneIndices!, weights: weights!,
      correctives: { moved: [], folds: [] },
    },
  };
}

/** The front line of the tube at a bend, forward of the upper bone and down from the joint, millimetres. */
function frontAt(bend: number, targets: readonly IAutoMovieMeshMorphTarget[]): (readonly [ahead: number, down: number])[] {
  const mesh: IAutoMovieMesh = tube();
  const { rest, place, poser } = prepareHumanSkinPoser(rigOf(hinge(0, 150)));
  const { posed, bones } = place([{ coordinate: { of: "lower", axis: "flexion" }, value: bend }]);
  const values: number[] = targets.map(({ weight }) => {
    const [{ coordinate, curve: { points } }] = weight!.factors as [(typeof weight & object)["factors"][number]];
    const value: number = poser.valueOf(coordinate)!(posed);
    const k: number = points.findIndex(({ source }) => source >= value);
    if (k <= 0) return k === 0 ? points[0]!.output : points.at(-1)!.output;
    const [a, b] = [points[k - 1]!, points[k]!];
    return a.output + (b.output - a.output) * (value - a.source) / (b.source - a.source);
  });
  const skinned: ArrayLike<number> = AutoMovieGeometrySkinning.prepareSkinMesh({ ...mesh, targets: [...targets] }, rest)(bones, values);
  return Array.from({ length: 2 * ALONG + 1 }, (_, i) => [1000 * skinned[3 * AROUND * i]!, -1000 * skinned[3 * AROUND * i + 1]!] as const);
}

/** How far the front stands off a straight limb of two bones: 50 before the nearer one, down to 120 mm below the joint. */
const offsetOf = (line: readonly (readonly [number, number])[], bend: number): number[] => {
  const [sin, cos]: [number, number] = [AutoMovieGeometryMath.sin(bend * Math.PI / 180), AutoMovieGeometryMath.cos(bend * Math.PI / 180)];
  return line.filter(([, down]) => Math.abs(down) < 120)
    .map(([ahead, down]) => Math.min(down <= 0 ? ahead : AutoMovieGeometryMath.hypot(ahead, down), down * cos + ahead * sin >= 0 ? ahead * cos - down * sin : Infinity) - 1000 * FRONT);
};

test("a limb that opens from its bound bend keeps its front at the distance from both bones", (): void => {
  const targets: IAutoMovieMeshMorphTarget[] = prepareOpeningTargets(tube(), rigOf(hinge(0, 150)), LINES, 1e-4);
  assert.deepEqual(targets.map(({ name }) => name), [1, 2, 3].map((i) => `lower_opening${i}`));
  const [blend, shaped]: number[][] = [[], targets].map((all) => offsetOf(frontAt(15.5, all), 15.5));
  const most = (all: readonly number[]): number => Math.max(...all.map(Math.abs));
  // The blend alone leaves a band of some millimetres beside the crease. Between two shapes the skin runs straight, which leaves a part of one.
  assert.ok(most(blend!) > 2.5 && most(shaped!) < 0.5, `${blend!.map((one) => one.toFixed(1)).join(" ")} and ${shaped!.map((one) => one.toFixed(1)).join(" ")}`);
});

test("the opening samples reuse the straight pose and never pose an unshared limb", (): void => {
  const rig = rigOf(hinge(0, 150));
  for (const shared of [true, false]) {
    const source = tube();
    const mesh: IAutoMovieMesh = shared ? source : {
      ...source,
      skin: { ...source.skin!, weights: Array.from(source.skin!.weights, (_, i) => i % 2) },
    };
    const prepared = prepareBodyTargetPoser(mesh, rig);
    const angles: number[] = [];
    const targets = prepareOpeningTargets(mesh, rig, LINES, 1e-4, undefined, {
      ...prepared,
      place(values) {
        angles.push(values[0]!.value);
        return prepared.place(values);
      },
    });
    assert.deepEqual(targets, prepareOpeningTargets(mesh, rig, LINES, 1e-4));
    assert.deepEqual(angles, shared ? [0, 30, 15] : []);
  }
});

test("the side that bends farther has no shape", (): void => {
  const targets: IAutoMovieMeshMorphTarget[] = prepareOpeningTargets(tube(), rigOf(hinge(0, 150)), LINES, 1e-4);
  for (const { weight } of targets) {
    const { points } = weight!.factors[0]!.curve;
    // The last point of a curve holds for every greater bend, so each shape has to be gone there.
    assert.ok(points.at(-1)!.source <= BOUND + 1e-9 && points.at(-1)!.output === 0, JSON.stringify(points));
    assert.deepEqual(points.map(({ source }) => source), points.map(({ source }) => source).sort((a, b) => a - b));
  }
  assert.deepEqual(prepareOpeningTargets(tube(), rigOf(hinge(BOUND, 150)), LINES, 1e-4), []);
});

test("a joint that also turns aside has none", (): void => {
  assert.deepEqual(prepareOpeningTargets(tube(), rigOf(hinge(0, 150, true)), LINES, 1e-4), []);
});

test("skips posing a hinge whose limit only bends farther", (): void => {
  const mesh: IAutoMovieMesh = tube();
  const rig: IAutoMovieSkinRig = rigOf(hinge(BOUND, 150));
  const prepared = prepareBodyTargetPoser(mesh, rig);
  let poseCalls: number = 0;
  const targets = prepareOpeningTargets(mesh, rig, LINES, 1e-4, undefined, {
    ...prepared,
    place(values) {
      ++poseCalls;
      return prepared.place(values);
    },
  });
  assert.deepEqual(targets, []);
  // Checking locally at rest skips the non-opening limit (150 deg) with zero full rig poses.
  assert.equal(poseCalls, 0);
});

test("mirrors symmetric left and right opening targets in half the poses", (): void => {
  checkMirror("symmetric");
});

test("poses the right flexion independently when its axis tilts", (): void => {
  checkMirror("tilt");
});

test("poses the side with an extra shared vertex independently", (): void => {
  checkMirror("support");
});

test("editing one limb after pairing invalidates its reflected opening", (): void => {
  checkMirror("shift");
});

function checkMirror(change: "symmetric" | "tilt" | "support" | "shift"): void {
  const base: IAutoMovieMesh = tube();
  const offset: number = base.positions.length / 3;
  const shiftZ: number = 0.2;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [...base.indices!];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  // Left limb shifted to +Z, right limb exact sagittal mirror at -Z.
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
  if (change === "support") {
    // The opposite row follows one bone alone, outside the shared support.
    const v: number = offset + (ALONG + 6) * AROUND;
    assert.equal(weights[2 * v], 0);
    weights[2 * v] = weights[2 * v + 1] = 0.5;
  }
  const bothMesh: IAutoMovieMesh = {
    positions, normals, uvs: null, indices,
    skin: {
      joints: ["leftUpper", "leftLower", "rightUpper", "rightLower"],
      method: "dual-quaternion",
      influences: 2,
      boneIndices,
      weights,
      correctives: { moved: [], folds: [] },
    },
  };
  const bothRig: IAutoMovieSkinRig = {
    rig: {
      type: "rig", id: "both",
      links: ["root", "leftUpper", "leftLower", "rightUpper", "rightLower"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [
        { id: "leftUpper", parent: "root", child: "leftUpper", frame: { position: { x: 0, y: 0, z: shiftZ }, rotation: still }, motion: { type: "axes", axes: [] } },
        { id: "leftLower", parent: "leftUpper", child: "leftLower", frame: { position: at(0, 0), rotation: still }, motion: hinge(0, 150) },
        { id: "rightUpper", parent: "root", child: "rightUpper", frame: { position: { x: 0, y: 0, z: -shiftZ }, rotation: still }, motion: { type: "axes", axes: [] } },
        { id: "rightLower", parent: "rightUpper", child: "rightLower", frame: { position: at(0, 0), rotation: still }, motion: hinge(0, 150) },
      ],
    },
    root: { position: at(0, 0), rotation: still },
  };
  const bothLines = [
    { joint: "leftUpper", pieces: [{ from: { x: 0, y: LENGTH, z: shiftZ }, to: { x: 0, y: 0, z: shiftZ } }] },
    { joint: "leftLower", pieces: [{ from: { x: 0, y: 0, z: shiftZ }, to: { x: LENGTH * SIN, y: -LENGTH * COS, z: shiftZ } }] },
    { joint: "rightUpper", pieces: [{ from: { x: 0, y: LENGTH, z: -shiftZ }, to: { x: 0, y: 0, z: -shiftZ } }] },
    { joint: "rightLower", pieces: [{ from: { x: 0, y: 0, z: -shiftZ }, to: { x: LENGTH * SIN, y: -LENGTH * COS, z: -shiftZ } }] },
  ];
  // Keep the direction of the turn and change only its world axis.
  const tested: IAutoMovieSkinRig = change === "tilt" ? {
    ...bothRig,
    rig: {
      ...bothRig.rig,
      joints: bothRig.rig.joints!.map((joint) =>
        joint.id !== "rightLower" || joint.motion.type !== "axes" ? joint : {
          ...joint,
          motion: {
            ...joint.motion,
            axes: joint.motion.axes.map((axis) =>
              axis.id === "flexion" ? { ...axis, direction: { x: 0.6, y: 0, z: 0.8 } } : axis,
            ),
          },
        },
      ),
    },
  } : bothRig;
  const partners: Int32Array = pairHumanSides(positions, indices);
  if (change === "shift")
    for (let i: number = 3 * offset; i < positions.length; i += 3)
      positions[i] = positions[i]! + 0.01;
  const runCounted = (p?: Int32Array) => {
    const prepared = prepareBodyTargetPoser(bothMesh, tested);
    let poses: number = 0;
    const targets = prepareOpeningTargets(bothMesh, tested, bothLines, 1e-4, undefined, {
      ...prepared,
      place(values) {
        ++poses;
        return prepared.place(values);
      },
    }, p);
    return { poses, targets };
  };
  const unmirrored = runCounted(undefined);
  const mirrored = runCounted(partners);
  assert.equal(unmirrored.poses, 6);
  assert.equal(mirrored.poses, change === "symmetric" ? 3 : 6);
  assertMirroredTargets(mirrored.targets, unmirrored.targets);
}
