import type { IAutoMovieMesh, IAutoMovieQuaternion, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySkinning } from "../../skinning/AutoMovieGeometrySkinning";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** An upper link that stands and a lower one that turns about `x` through the middle of the strip, in radians. */
function links(angle: number): IAutoMovieResolvedBone[] {
  const turn: IAutoMovieQuaternion = { x: AutoMovieGeometryMath.sin(angle / 2), y: 0, z: 0, w: AutoMovieGeometryMath.cos(angle / 2) };
  return [
    { bone: "upper", parent: null, localRotation: STILL, worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: STILL },
    { bone: "lower", parent: "upper", localRotation: turn, worldPosition: { x: 0, y: 1, z: 0 }, worldRotation: turn },
  ];
}

/** A strip in the plane `z = 0` from `y = 0` to `y = 2`, whose middle row both links carry. */
function strip(method: "linear" | "dual-quaternion"): IAutoMovieMesh {
  return {
    positions: [-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0, -1, 2, 0, 1, 2, 0],
    normals: null, uvs: null, indices: [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4],
    skin: {
      influences: 2, joints: ["upper", "lower"], method,
      boneIndices: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], weights: [1, 0, 1, 0, 0.5, 0.5, 0.5, 0.5, 0, 1, 0, 1],
    },
  };
}

function patch(positions: number[], normals: number[] | null = null): IAutoMovieMesh {
  return { positions, normals, uvs: null, indices: null, skin: null };
}

function close(a: ArrayLike<number>, b: ArrayLike<number>, reason: string = ""): void {
  assert.equal(a.length, b.length);
  for (let i: number = 0; i < a.length; ++i) assert.ok(Math.abs(a[i]! - b[i]!) < 1e-12, `${reason} ${i}: ${a[i]} against ${b[i]}`);
}

test("a mesh takes the weights of the skin beneath it and goes along with its joints", (): void => {
  const lies: IAutoMovieMesh = patch([0, 0, 0.1, 0, 1, 0.1, 0.5, 2, 0.1]);
  const hung: IAutoMovieMesh = AutoMovieGeometrySkinning.prepareHanging(strip("dual-quaternion"))(lies);
  close(hung.positions, lies.positions);
  const { boneIndices, weights } = hung.skin!;
  const share = (vertex: number, bone: number): number =>
    [0, 1].reduce((sum, slot) => sum + (boneIndices[2 * vertex + slot] === bone ? weights[2 * vertex + slot]! : 0), 0);
  close([share(0, 0), share(1, 0), share(1, 1), share(2, 1)], [1, 0.5, 0.5, 1]);
  // Of a quarter turn the middle row takes the half.
  const half: number = Math.SQRT1_2;
  close(AutoMovieGeometrySkinning.prepareSkinMesh(hung, links(0))(links(Math.PI / 2)), [0, 0, 0.1, 0, 1 - 0.1 * half, 0.1 * half, 0.5, 0.9, 1]);
});

test("a mesh that was laid on a bent skin goes back to rest with it, at the same distance", (): void => {
  const angle: number = 1;
  const [sin, cos] = [AutoMovieGeometryMath.sin(angle), AutoMovieGeometryMath.cos(angle)];
  for (const method of ["linear", "dual-quaternion"] as const) {
    const skin: IAutoMovieMesh = strip(method);
    const [rest, bones] = [links(0), links(angle)];
    const positions: number[] = AutoMovieGeometrySkinning.prepareSkinMesh(skin, rest)(bones);
    // A tenth above the end of the strip, and above the middle of its lower face.
    const above = (along: number): number[] => [0, 1 + along * cos - 0.1 * sin, along * sin + 0.1 * cos];
    const laid: IAutoMovieMesh = patch([...above(1), ...above(0.5)], [0, -sin, cos, 0, -sin, cos]);
    const hung: IAutoMovieMesh = AutoMovieGeometrySkinning.prepareHanging(skin, { rest, bones, positions })(laid);
    close(hung.positions.slice(0, 3), [0, 2, 0.1], method);
    close(hung.normals!.slice(0, 3), [0, 0, 1], method);
    close(AutoMovieGeometrySkinning.prepareSkinMesh(hung, rest)(bones).slice(0, 3), above(1), method);
    if (method === "linear") continue;
    const [x, y, z] = hung.positions.slice(3, 6) as [number, number, number];
    close([Math.sqrt(x * x + (y - 1.5) * (y - 1.5) + z * z)], [0.1], method);
  }
});

test("a mesh laid on a stance whose linear blend has nearly collapsed tells how far it stays short", (): void => {
  const degree: number = Math.PI / 180;
  // A tenth of a metre from the middle row, on which half of the turn of 179.9 degrees works.
  const laid: IAutoMovieMesh = patch([0, 1.1, 0]);
  const hang = (method: "linear" | "dual-quaternion"): AutoMovieGeometrySkinning.IHungMesh => {
    const skin: IAutoMovieMesh = strip(method);
    const [rest, bones] = [links(0), links(179.9 * degree)];
    return AutoMovieGeometrySkinning.prepareHanging(skin, { rest, bones, positions: AutoMovieGeometrySkinning.prepareSkinMesh(skin, rest)(bones) })(laid);
  };
  // The blend shrinks this way by sin(0.05 deg). The default gain peaks at scale 1/32.
  const ratio: number = 32 * Math.sin(0.05 * degree);
  const { short } = hang("linear");
  assert.ok(Math.abs(short! - 0.1 / (ratio * ratio + 1)) < 1e-9, `${short}`);
  assert.equal("short" in hang("dual-quaternion"), false);
});

test("a carried place parts from the drawn face by no more than a corner goes with the weights of the place", (): void => {
  const [rest, bones] = [links(0), links(Math.PI / 2)];
  for (const method of ["linear", "dual-quaternion"] as const) {
    const skin: IAutoMovieMesh = strip(method);
    // The middle of the edge between a corner on the pivot and one that the lower link carries alone.
    const hung: IAutoMovieMesh = AutoMovieGeometrySkinning.prepareHanging(skin)(patch([0, 1.5, 0]));
    const carry = (positions: number[]): number[] =>
      AutoMovieGeometrySkinning.prepareSkinMesh({ ...hung, positions }, rest)(bones);
    const drawn: number[] = AutoMovieGeometrySkinning.prepareSkinMesh(skin, rest)(bones);
    const middle: number[] = [0, 1, 2].map((axis) => (drawn[6 + axis]! + drawn[15 + axis]!) / 2);
    const place: number[] = carry(hung.positions as number[]);
    const gap: number = AutoMovieGeometryMath.hypot(place[0]! - middle[0]!, place[1]! - middle[1]!, place[2]! - middle[2]!);
    // A quarter of the place follows the upper link. Its blend turns it by twice this angle.
    const half: number = Math.atan2(0.75 * Math.SQRT1_2, 0.25 + 0.75 * Math.SQRT1_2);
    close([gap], [method === "linear" ? Math.SQRT2 / 8 : Math.sin(Math.PI / 4 - half)], method);
    const farthest: number = Math.max(...[2, 3, 5].map((corner) => {
      const at: number[] = [0, 1, 2].map((axis) => 3 * corner + axis);
      const moved: number[] = carry(at.map((one) => skin.positions[one]!));
      return AutoMovieGeometryMath.hypot(moved[0]! - drawn[at[0]!]!, moved[1]! - drawn[at[1]!]!, moved[2]! - drawn[at[2]!]!);
    }));
    assert.ok(gap <= farthest + 1e-12, `${method}: ${gap} against ${farthest}`);
  }
});

test("a target of the skin does not reach what hangs on it, and changes the gap by no more than its own way", (): void => {
  const way: number = 0.02;
  for (const method of ["linear", "dual-quaternion"] as const) {
    const plain: IAutoMovieMesh = strip(method);
    const skin: IAutoMovieMesh = {
      ...plain,
      targets: [{
        name: "rise", indices: null, positions: Array.from(plain.positions, (_, at) => at % 3 === 2 ? way : 0), normals: null,
      }],
    };
    const lies: IAutoMovieMesh = patch([0, 1.5, 0.1]);
    const hung: IAutoMovieMesh = AutoMovieGeometrySkinning.prepareHanging(skin)(lies);
    assert.deepEqual(hung, AutoMovieGeometrySkinning.prepareHanging(plain)(lies));
    for (const angle of [0, Math.PI / 2]) {
      const place: number[] = AutoMovieGeometrySkinning.prepareSkinMesh(hung, links(0))(links(angle));
      const gapAt = (weight: number): number => {
        const drawn: number[] = AutoMovieGeometrySkinning.prepareSkinMesh(skin, links(0))(links(angle), [weight]);
        const [x, y, z] = [0, 1, 2].map((axis) => place[axis]! - (drawn[6 + axis]! + drawn[15 + axis]!) / 2) as
          [number, number, number];
        return AutoMovieGeometryMath.hypot(x, y, z);
      };
      const change: number = Math.abs(gapAt(1) - gapAt(0));
      assert.ok(change <= way + 1e-12, `${method} at ${angle}: ${change}`);
      if (angle === 0) close([gapAt(0), gapAt(1)], [0.1, 0.1 - way], method);
    }
  }
});

test("a mesh with an anchor moves as one piece", (): void => {
  const button: IAutoMovieMesh = patch([0, 0.4, 0.1, 0.3, 0.8, 0.1, 0, 1.2, 0.1]);
  const hung: IAutoMovieMesh = AutoMovieGeometrySkinning.prepareHanging(strip("dual-quaternion"))(button, { x: 0, y: 0.8, z: 0 });
  const posed: number[] = AutoMovieGeometrySkinning.prepareSkinMesh(hung, links(0))(links(1.2));
  const length = (points: ArrayLike<number>, a: number, b: number): number =>
    AutoMovieGeometryMath.hypot(points[3 * a]! - points[3 * b]!, points[3 * a + 1]! - points[3 * b + 1]!, points[3 * a + 2]! - points[3 * b + 2]!);
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) close([length(posed, a, b)], [length(button.positions, a, b)]);
  assert.ok(Math.abs(posed[7]! - button.positions[7]!) > 0.01);
});

test("hanging from a blended seam restores unit and quarter offsets through a half turn", () => {
  const base = strip("linear");
  const skin: IAutoMovieMesh = { ...base, skin: {
    ...base.skin!, weights: [1, 0, 1, 0, 33 / 64, 31 / 64, 33 / 64, 31 / 64, 0, 1, 0, 1],
  } };
  const rest = links(0);
  const half = { x: 1, y: 0, z: 0, w: 0 };
  const bones = [rest[0]!, { ...rest[1]!, worldRotation: half, localRotation: half }];
  const positions = AutoMovieGeometrySkinning.prepareSkinMesh(skin, rest)(bones);
  const hang = AutoMovieGeometrySkinning.prepareHanging(skin, { rest, bones, positions });
  for (const z of [1, 0.25, 1]) {
    const laid = patch([0, 1, z]);
    const held = hang(laid, { x: 0, y: 1, z: 0 });
    close(held.positions, [0, 1, 16 * z]);
    assert.equal(held.short, z / 2);
    close(AutoMovieGeometrySkinning.prepareSkinMesh(held, rest)(bones), [0, 1, z / 2]);
  }
});
