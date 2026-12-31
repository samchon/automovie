import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMeshMorphTarget, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pairHumanSides } from "../skin-rig/pairHumanSides";
import type { IBoneEnd } from "./IBoneEnd";
import { prepareBoneEndTargets } from "./prepareBoneEndTargets";

const AROUND: number = 72;
const ALONG: number = 80;
const still = { x: 0, y: 0, z: 0, w: 1 };

/** A hanging leg whose hock lies at 0.5 m under a hip at 1 m. Its section is a circle of 5 cm. */
const REST: readonly IAutoMovieResolvedBone[] = [
  { bone: "hip", localRotation: still, worldPosition: { x: 0, y: 1, z: 0 }, worldRotation: still },
  { bone: "hock", parent: "hip", localRotation: still, worldPosition: { x: 0, y: 0.5, z: 0 }, worldRotation: still },
];

/** A bend about +Z takes the shank towards +X, so the hock opens towards -X. */
const JOINTS = {
  axes: { hock: { flexion: { x: 0, y: 0, z: 1 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 1, z: 0 } } },
  rests: {},
};

const END: IBoneEnd = { bone: "hock", breadth: 0.1, square: 4, reach: [0.6, 1.5], bared: [20, 90] };

/** An upright round tube, around the leg or beside it. */
function tube(offset: number = 0): { positions: number[]; normals: number[]; indices: number[]; accuracy: number } {
  const [positions, normals, indices]: number[][] = [[], [], []];
  for (let i: number = 0; i <= ALONG; ++i)
    for (let j: number = 0; j < AROUND; ++j) {
      const angle: number = (2 * Math.PI * j) / AROUND;
      positions!.push(0.05 * AutoMovieGeometryMath.cos(angle), 0.1 + (0.8 * i) / ALONG, offset + 0.05 * AutoMovieGeometryMath.sin(angle));
      normals!.push(AutoMovieGeometryMath.cos(angle), 0, AutoMovieGeometryMath.sin(angle));
      const [a, b]: [number, number] = [AROUND * i + j, AROUND * i + ((j + 1) % AROUND)];
      if (i < ALONG) indices!.push(a, a + AROUND, b, b, a + AROUND, b + AROUND);
    }
  return { positions: positions!, normals: normals!, indices: indices!, accuracy: 1e-4 };
}

/** The shift of every vertex that a target moves. */
function shifts({ indices, positions }: IAutoMovieMeshMorphTarget): Map<number, number[]> {
  return new Map(
    Array.from(indices!, (v, i): [number, number[]] => [v, [0, 1, 2].map((k) => positions[3 * i + k]!)])
      .filter(([, shift]) => shift.some((d) => d !== 0)),
  );
}

test("the open side of a bent hinge fills the corners of its drum and keeps breadth and depth", (): void => {
  const skin = tube();
  const [target, ...others] = prepareBoneEndTargets(skin, REST, JOINTS, [END]);
  assert.equal(others.length, 0);
  assert.deepEqual(target!.weight!.factors, [{
    coordinate: { of: "hock", axis: "flexion" },
    curve: { points: [{ source: 20, output: 0 }, { source: 90, output: 1 }] },
  }]);
  const moved = shifts(target!);
  assert.ok(moved.size > 0);
  let most: number = 0;
  for (const [v, shift] of moved) {
    const [x, y, z]: number[] = [0, 1, 2].map((k) => skin.positions[3 * v + k]!);
    // Only the open side moves, near the joint, and never beyond the depth or the breadth.
    assert.ok(x! < 0 && Math.abs(y! - 0.5) < 1.5 * 0.05 && shift[1] === 0);
    assert.ok(x! + shift[0]! > -0.0501 && Math.abs(z! + shift[2]!) < 0.0501);
    most = Math.max(most, AutoMovieGeometryMath.hypot(shift[0]!, shift[1]!, shift[2]!));
  }
  // At 45 degrees the drum lies 0.0095 m outside the circle.
  assert.ok(most > 0.007 && most < 0.0095);
});

test("a hinge that no skin surrounds, and one that the rig lacks, have no target", (): void => {
  assert.deepEqual(prepareBoneEndTargets(tube(0.4), REST, JOINTS, [END]), []);
  assert.deepEqual(prepareBoneEndTargets(tube(), REST, JOINTS, [{ ...END, bone: "fetlock" }]), []);
});

test("mirrors symmetric left and right bone-end targets with one solve", (): void => {
  const left = tube(-0.15);
  const offset: number = left.positions.length / 3;
  // Build the exact sagittal reflection (z -> -z, reversed triangle winding) for the right limb.
  const positions: number[] = [...left.positions];
  const normals: number[] = [...left.normals];
  const indices: number[] = [...left.indices];
  for (let v: number = 0; v < offset; ++v) {
    positions.push(left.positions[3 * v]!, left.positions[3 * v + 1]!, -left.positions[3 * v + 2]!);
    normals.push(left.normals[3 * v]!, left.normals[3 * v + 1]!, -left.normals[3 * v + 2]!);
  }
  for (let i: number = 0; i < left.indices.length; i += 3)
    indices.push(offset + left.indices[i]!, offset + left.indices[i + 2]!, offset + left.indices[i + 1]!);
  const skin = { positions, normals, indices, accuracy: 1e-4 };
  const rest: readonly IAutoMovieResolvedBone[] = [
    { bone: "leftHip", localRotation: still, worldPosition: { x: 0, y: 1, z: -0.15 }, worldRotation: still },
    { bone: "leftHock", parent: "leftHip", localRotation: still, worldPosition: { x: 0, y: 0.5, z: -0.15 }, worldRotation: still },
    { bone: "rightHip", localRotation: still, worldPosition: { x: 0, y: 1, z: 0.15 }, worldRotation: still },
    { bone: "rightHock", parent: "rightHip", localRotation: still, worldPosition: { x: 0, y: 0.5, z: 0.15 }, worldRotation: still },
  ];
  const joints = {
    axes: {
      leftHock: JOINTS.axes.hock,
      rightHock: JOINTS.axes.hock,
    },
    rests: {},
  };
  const ends: readonly IBoneEnd[] = [
    { ...END, bone: "leftHock" },
    { ...END, bone: "rightHock" },
  ];
  const partners: Int32Array = pairHumanSides(positions, indices);
  const solvedWithout: string[] = [];
  const full = prepareBoneEndTargets(skin, rest, joints, ends, undefined, undefined, (bone) => solvedWithout.push(bone));
  const solvedWith: string[] = [];
  const mirrored = prepareBoneEndTargets(skin, rest, joints, ends, undefined, partners, (bone) => solvedWith.push(bone));
  // Positive control: without partners both sides solve; with partners only leftHock solves.
  assert.deepEqual(solvedWithout, ["leftHock", "rightHock"]);
  assert.deepEqual(solvedWith, ["leftHock"]);
  assert.equal(mirrored.length, 2);
  assert.equal(full.length, 2);
  // A girth edit leaves the normals of a cylinder and the topology
  // unchanged. Only the edited side should need another correction.
  const wider = {
    ...skin,
    positions: positions.map((x, i) =>
      i < 3 * offset || i % 3 === 1 ? x
        : i % 3 === 0 ? x * 1.1 : 0.15 + (x - 0.15) * 1.1,
    ),
  };
  const independent = prepareBoneEndTargets(wider, rest, joints, ends);
  assert.deepEqual(independent[0], full[0]);
  assert.notDeepEqual(independent[1]!.positions, full[1]!.positions);
  const edited = prepareBoneEndTargets(wider, rest, joints, ends, undefined, partners);
  assert.deepEqual(edited.map((target) => target.indices!.length),
    independent.map((target) => target.indices!.length));
  assert.deepEqual(edited, independent);
  const oneWay = partners.slice();
  oneWay[mirrored[0]!.indices![0]!] = -1;
  const second: string[] = [];
  assert.deepEqual(prepareBoneEndTargets(skin, rest, joints, ends, undefined, oneWay,
    (bone) => second.push(bone)), full);
  assert.deepEqual(second, solvedWithout);
  assert.deepEqual(prepareBoneEndTargets(skin, rest, joints, ends, undefined, partners), mirrored);

  for (let k: number = 0; k < 2; ++k) {
    assert.equal(mirrored[k]!.name, full[k]!.name);
    assert.deepEqual(mirrored[k]!.indices, full[k]!.indices);
    assert.deepEqual(mirrored[k]!.weight, full[k]!.weight);
    for (let i: number = 0; i < full[k]!.positions.length; ++i)
      assert.ok(Math.abs(mirrored[k]!.positions[i]! - full[k]!.positions[i]!) < 1e-9);
    for (let i: number = 0; i < full[k]!.normals!.length; ++i)
      assert.ok(Math.abs(mirrored[k]!.normals![i]! - full[k]!.normals![i]!) < 1e-6);
  }
});
