import { AutoMovieGeometryMath, AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieMeshMorphTarget, IAutoMovieRigJoint, IAutoMovieSkinRig, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pairHumanSides } from "../skin-rig/pairHumanSides";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import { prepareBodyTargetPoser } from "./prepareBodyTargetPoser";
import { prepareClosingTargets } from "./prepareClosingTargets";

const still = { x: 0, y: 0, z: 0, w: 1 };
/** Each hip lies 90 mm aside, and each leg of 800 leans out by 4 degrees. */
const [ASIDE, LONG, LEAN]: readonly [number, number, number] = [0.09, 0.8, 4];
const SLOPE: number = AutoMovieGeometryMath.tan(LEAN * Math.PI / 180);
const [AROUND, ALONG]: readonly [number, number] = [24, 30];

type IAxis = readonly [id: "flexion" | "abduction" | "twist", direction: IAutoMovieVector3];
const FLEXION: IAxis = ["flexion", { x: 0, y: 0, z: 1 }];
const ABDUCTION: IAxis = ["abduction", { x: 1, y: 0, z: 0 }];
const TWIST: IAxis = ["twist", { x: 0, y: 1, z: 0 }];
const turns = (...axes: readonly IAxis[]): IAutoMovieRigJoint["motion"] => ({
  type: "axes", axes: axes.map(([id, direction]) => ({ id, motion: "turn", direction, range: { least: -90, most: 90 }, rest: 0 })),
});
const SIDES = [["left", 1], ["right", -1]] as const;
const joint = (child: string, parent: string, position: IAutoMovieVector3, motion: IAutoMovieRigJoint["motion"]): IAutoMovieRigJoint =>
  ({ id: child, parent, child, frame: { position, rotation: still }, motion });
/** A spine of two bones that goes up from the same trunk and turns as the hips do. It comes first, as in the rig of a person. */
const SPINE: readonly IAutoMovieRigJoint[] = [
  joint("spine", "trunk", { x: 0, y: 0.1, z: 0 }, turns(FLEXION, ABDUCTION)), joint("chest", "spine", { x: 0, y: 0.2, z: 0 }, turns(FLEXION)),
];
const rigOf = (joints: readonly IAutoMovieRigJoint[]): IAutoMovieSkinRig => ({
  rig: { type: "rig", id: "limbs", links: ["trunk", ...joints.map(({ child }) => child)].map((id) => ({ id, mass: null, solids: [] })), joints: [...joints] },
  root: { position: { x: 0, y: 0, z: 0 }, rotation: still },
});
const RIG: IAutoMovieSkinRig = rigOf([...SPINE, ...SIDES.flatMap(([side, sign]): IAutoMovieRigJoint[] => {
  const half = { x: 0, y: -LONG / 2, z: sign * SLOPE * LONG / 2 };
  return [
    joint(`${side}Upper`, "trunk", { x: 0, y: 0, z: sign * ASIDE }, turns(FLEXION, ABDUCTION)),
    // A helper at the hip itself that only takes a share of the twist.
    joint(`${side}Twist`, `${side}Upper`, { x: 0, y: 0, z: 0 }, turns(TWIST)),
    joint(`${side}Lower`, `${side}Upper`, half, turns(FLEXION)), joint(`${side}Foot`, `${side}Lower`, half, turns(FLEXION)),
  ];
})]);

/** The skin of the left thigh, 80 mm round its bone, which follows the trunk by less and less on its way down. */
function thigh(): IAutoMovieMesh {
  const [positions, normals, indices, weights]: number[][] = [[], [], [], []];
  for (let i: number = 0; i <= ALONG; ++i)
    for (let j: number = 0; j < AROUND; ++j) {
      const [angle, down]: [number, number] = [2 * Math.PI * j / AROUND, 0.02 + 0.38 * i / ALONG];
      const x: number = AutoMovieGeometryMath.cos(angle);
      const z: number = AutoMovieGeometryMath.sin(angle);
      positions!.push(0.08 * x, -down, ASIDE + SLOPE * down + 0.08 * z);
      normals!.push(x, 0, z);
      const share: number = Math.min(1, 0.2 + 2 * down);
      weights!.push(1 - share, share);
      const [a, b]: [number, number] = [AROUND * i + j, AROUND * i + (j + 1) % AROUND];
      if (i < ALONG) indices!.push(a, a + AROUND, b, b, a + AROUND, b + AROUND);
    }
  return {
    positions: positions!, normals: normals!, uvs: null, indices: indices!,
    skin: { joints: ["trunk", "leftUpper"], method: "dual-quaternion", influences: 2, boneIndices: Array.from({ length: weights!.length }, (_, k) => k % 2), weights: weights! },
  };
}

/** The skin at some angles, millimetres aside on the line that faces the other leg, on the one that faces away and on one 30 degrees beside the first. */
function asideAt(angles: Readonly<Record<string, number>>, targets: readonly IAutoMovieMeshMorphTarget[]): readonly (readonly number[])[] {
  const mesh: IAutoMovieMesh = thigh();
  const { rest, place, poser } = prepareHumanSkinPoser(RIG);
  const { posed, bones } = place(Object.entries(angles).map(([axis, value]) => ({ coordinate: { of: "leftUpper", axis }, value })));
  const values: number[] = targets.map(({ weight }) => weight!.factors.reduce((all, { coordinate, curve: { points } }) => {
    const value: number = poser.valueOf(coordinate)!(posed);
    const k: number = points.findIndex(({ source }) => source >= value);
    if (k <= 0) return all * (k === 0 ? points[0]!.output : points.at(-1)!.output);
    const [a, b] = [points[k - 1]!, points[k]!];
    return all * (a.output + (b.output - a.output) * (value - a.source) / (b.source - a.source));
  }, 1));
  const skinned: ArrayLike<number> = AutoMovieGeometrySkinning.prepareSkinMesh({ ...mesh, targets: [...targets] }, rest)(bones, values);
  return [3 * AROUND / 4, AROUND / 4, 5 * AROUND / 6].map((j) => Array.from({ length: ALONG + 1 }, (_, i) => 1000 * skinned[3 * (AROUND * i + j) + 2]!));
}

/** The turn about the hip that brings the ankle under it. */
const CLOSED: number = [LEAN, -LEAN].reduce((a, b) => (asideAt({ abduction: a }, [])[0]!.at(-1)! < asideAt({ abduction: b }, [])[0]!.at(-1)! ? a : b));

test("the skin that faces the other leg closes as the leg does and the outer side stays", (): void => {
  const targets: IAutoMovieMeshMorphTarget[] = prepareClosingTargets(thigh(), RIG, 1e-4);
  assert.deepEqual(targets.map(({ name }) => name), [1, 2, 3].map((i) => `leftUpper_closing${i}`));
  const [[bare, outer], [closed, side]] = [[], targets].map((all) => asideAt({ abduction: CLOSED }, all)) as [number[][], number[][]];
  // The leg alone carries this line to 10 beside the middle at every height, for it leaves the bone by 80 everywhere.
  const [open, left]: number[] = [bare!, closed!].map((line) => Math.max(...line.map((aside) => Math.abs(aside - 10))));
  assert.ok(open! > 3 && left! < 0.5, `${bare!.map((one) => one.toFixed(1)).join(" ")} and ${closed!.map((one) => one.toFixed(1)).join(" ")}`);
  side!.forEach((aside, i) => assert.ok(Math.abs(aside - outer![i]!) < 1e-6));
});

test("the corner beside the inner side closes as far as that side", (): void => {
  const beside: readonly number[] = asideAt({ abduction: CLOSED }, prepareClosingTargets(thigh(), RIG, 1e-4))[2]!;
  // The leg alone carries this line to 90 less 80 by the cosine of 30 degrees.
  const left: number = Math.max(...beside.map((aside) => Math.abs(aside - (90 - 80 * Math.sqrt(3) / 2))));
  assert.ok(left < 0.5, beside.map((one) => one.toFixed(1)).join(" "));
});

test("a row of limbs and two that go apart have none", (): void => {
  const limb = (name: string, aside: number, slope: number): IAutoMovieRigJoint[] => {
    const half = { x: 0, y: -LONG / 2, z: slope * LONG / 2 };
    return [joint(`${name}Upper`, "trunk", { x: 0, y: 0, z: aside }, turns(FLEXION, ABDUCTION)), joint(`${name}Lower`, `${name}Upper`, half, turns(FLEXION))];
  };
  const row = [...limb("left", ASIDE, SLOPE), ...limb("middle", 0, 0), ...limb("right", -ASIDE, -SLOPE)];
  const apart = [...limb("left", ASIDE, 1), ...limb("right", -ASIDE, -1)];
  for (const joints of [row, apart]) assert.deepEqual(prepareClosingTargets(thigh(), rigOf(joints), 1e-4), []);
});

test("no skin is brought over the middle", (): void => {
  const [closed] = asideAt({ abduction: 2 * CLOSED }, prepareClosingTargets(thigh(), RIG, 1e-4));
  const [bare] = asideAt({ abduction: 2 * CLOSED }, []);
  closed!.forEach((aside, i) => assert.ok(aside > Math.min(-0.1, bare![i]! - 0.1), `${aside} for ${bare![i]}`));
});

test("a thigh that is bent forward keeps its skin", (): void => {
  const targets: IAutoMovieMeshMorphTarget[] = prepareClosingTargets(thigh(), RIG, 1e-4);
  const [bent, bare]: (readonly number[])[] = [targets, []].map((all) => asideAt({ flexion: 60, abduction: CLOSED }, all)[0]!);
  bent!.forEach((aside, i) => assert.ok(Math.abs(aside - bare![i]!) < 1e-9));
});

test("chooses the closing sign from the rest axis without a throwaway rig pose", (): void => {
  const mesh: IAutoMovieMesh = thigh();
  const prepared = prepareBodyTargetPoser(mesh, RIG);
  let poseCalls: number = 0;
  const targets = prepareClosingTargets(mesh, RIG, 1e-4, undefined, {
    ...prepared,
    place(values) {
      ++poseCalls;
      return prepared.place(values);
    },
  });
  assert.equal(targets.length, 3);
  // Three sample turns (0.5, 1, 2) only; probing both +lean and -lean took 4 poses.
  assert.equal(poseCalls, 3);
});

test("mirrors symmetric left and right closing targets in half the poses", (): void => {
  const left: IAutoMovieMesh = thigh();
  const offset: number = left.positions.length / 3;
  const positions: number[] = [...left.positions];
  const normals: number[] = [...left.normals!];
  const indices: number[] = [...left.indices!];
  const boneIndices: number[] = [...left.skin!.boneIndices];
  const weights: number[] = [...left.skin!.weights];
  for (let v: number = 0; v < offset; ++v) {
    positions.push(left.positions[3 * v]!, left.positions[3 * v + 1]!, -left.positions[3 * v + 2]!);
    normals.push(left.normals![3 * v]!, left.normals![3 * v + 1]!, -left.normals![3 * v + 2]!);
    boneIndices.push(0, 2);
    weights.push(left.skin!.weights[2 * v]!, left.skin!.weights[2 * v + 1]!);
  }
  for (let i: number = 0; i < left.indices!.length; i += 3)
    indices.push(offset + left.indices![i]!, offset + left.indices![i + 2]!, offset + left.indices![i + 1]!);
  const bothMesh: IAutoMovieMesh = {
    positions, normals, uvs: null, indices,
    skin: {
      joints: ["trunk", "leftUpper", "rightUpper"],
      method: "dual-quaternion",
      influences: 2,
      boneIndices,
      weights,
    },
  };
  const partners: Int32Array = pairHumanSides(positions, indices);
  const runCounted = (p?: Int32Array) => {
    const prepared = prepareBodyTargetPoser(bothMesh, RIG);
    let poses: number = 0;
    const targets = prepareClosingTargets(bothMesh, RIG, 1e-4, undefined, {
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
  // Positive control: 6 poses without partners, 3 poses with partners.
  assert.equal(unmirrored.poses, 6);
  assert.equal(mirrored.poses, 3);
  assert.equal(mirrored.targets.length, unmirrored.targets.length);
  for (let k: number = 0; k < unmirrored.targets.length; ++k) {
    assert.equal(mirrored.targets[k]!.name, unmirrored.targets[k]!.name);
    assert.deepEqual(mirrored.targets[k]!.indices, unmirrored.targets[k]!.indices);
    assert.deepEqual(mirrored.targets[k]!.weight, unmirrored.targets[k]!.weight);
    for (let i: number = 0; i < unmirrored.targets[k]!.positions.length; ++i)
      assert.ok(Math.abs(mirrored.targets[k]!.positions[i]! - unmirrored.targets[k]!.positions[i]!) < 1e-7);
    for (let i: number = 0; i < unmirrored.targets[k]!.normals!.length; ++i)
      assert.ok(Math.abs(mirrored.targets[k]!.normals![i]! - unmirrored.targets[k]!.normals![i]!) < 1e-5);
  }
});
