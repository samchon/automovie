import type { IAutoMovieMesh, IAutoMovieQuaternion, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath as M } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySkinning as Skin } from "../../skinning/AutoMovieGeometrySkinning";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** An upper link that stands and a lower one that turns about `x` through the middle of the strip, in radians. */
function links(angle: number): IAutoMovieResolvedBone[] {
  const turn: IAutoMovieQuaternion = { x: M.sin(angle / 2), y: 0, z: 0, w: M.cos(angle / 2) };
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
  const hung: IAutoMovieMesh = Skin.prepareHanging(strip("dual-quaternion"))(lies);
  close(hung.positions, lies.positions);
  const { boneIndices, weights } = hung.skin!;
  const share = (vertex: number, bone: number): number =>
    [0, 1].reduce((sum, slot) => sum + (boneIndices[2 * vertex + slot] === bone ? weights[2 * vertex + slot]! : 0), 0);
  close([share(0, 0), share(1, 0), share(1, 1), share(2, 1)], [1, 0.5, 0.5, 1]);
  // Of a quarter turn the middle row takes the half.
  const half: number = Math.SQRT1_2;
  close(Skin.prepareSkinMesh(hung, links(0))(links(Math.PI / 2)), [0, 0, 0.1, 0, 1 - 0.1 * half, 0.1 * half, 0.5, 0.9, 1]);
});

test("a mesh that was laid on a bent skin goes back to rest with it, at the same distance", (): void => {
  const angle: number = 1;
  const [sin, cos] = [M.sin(angle), M.cos(angle)];
  for (const method of ["linear", "dual-quaternion"] as const) {
    const skin: IAutoMovieMesh = strip(method);
    const [rest, bones] = [links(0), links(angle)];
    const positions: number[] = Skin.prepareSkinMesh(skin, rest)(bones);
    // A tenth above the end of the strip, and above the middle of its lower face.
    const above = (along: number): number[] => [0, 1 + along * cos - 0.1 * sin, along * sin + 0.1 * cos];
    const laid: IAutoMovieMesh = patch([...above(1), ...above(0.5)], [0, -sin, cos, 0, -sin, cos]);
    const hung: IAutoMovieMesh = Skin.prepareHanging(skin, { rest, bones, positions })(laid);
    close(hung.positions.slice(0, 3), [0, 2, 0.1], method);
    close(hung.normals!.slice(0, 3), [0, 0, 1], method);
    close(Skin.prepareSkinMesh(hung, rest)(bones).slice(0, 3), above(1), method);
    if (method === "linear") continue;
    const [x, y, z] = hung.positions.slice(3, 6) as [number, number, number];
    close([Math.sqrt(x * x + (y - 1.5) * (y - 1.5) + z * z)], [0.1], method);
  }
});

test("a mesh with an anchor moves as one piece", (): void => {
  const button: IAutoMovieMesh = patch([0, 0.4, 0.1, 0.3, 0.8, 0.1, 0, 1.2, 0.1]);
  const hung: IAutoMovieMesh = Skin.prepareHanging(strip("dual-quaternion"))(button, { x: 0, y: 0.8, z: 0 });
  const posed: number[] = Skin.prepareSkinMesh(hung, links(0))(links(1.2));
  const length = (points: ArrayLike<number>, a: number, b: number): number =>
    M.hypot(points[3 * a]! - points[3 * b]!, points[3 * a + 1]! - points[3 * b + 1]!, points[3 * a + 2]! - points[3 * b + 2]!);
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) close([length(posed, a, b)], [length(button.positions, a, b)]);
  assert.ok(Math.abs(posed[7]! - button.positions[7]!) > 0.01);
});
