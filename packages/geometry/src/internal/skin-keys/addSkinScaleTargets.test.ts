import type { IAutoMovieMesh, IAutoMovieModelOutput, IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { addSkinScaleTargets } from "./addSkinScaleTargets";

const PLACES: readonly number[] = [1, 2, 3, -1, 0, 0, 0, 4, 0];

function partOf(mesh: object, attachedBone: string | null = null): IAutoMovieModelPart {
  return { id: "chest", name: null, material: null, transform: null, attachedBone, geometry: { type: "mesh", mesh } } as unknown as IAutoMovieModelPart;
}
function scaleOf(part: string, axis: "x" | "y" | "z"): IAutoMovieModelOutput {
  return { channel: "breath", factor: 1, to: { type: "scale", part, axis } };
}

test("gives a skin one target for each axis that scales it, and leaves every other part alone", (): void => {
  const mesh = { positions: Float32Array.from(PLACES), normals: [0, 0, 1, 0, 1, 0, 1, 0, 0], uvs: null, indices: [0, 1, 2], skin: { joints: [] },
    targets: [{ name: "smile", positions: [], normals: null }] } as unknown as IAutoMovieMesh;
  const skinned: IAutoMovieModelPart = partOf(mesh);
  const outputs: readonly IAutoMovieModelOutput[] = [scaleOf("chest", "y"), scaleOf("chest", "y"), scaleOf("tail", "x")];
  const { geometry }: IAutoMovieModelPart = addSkinScaleTargets(skinned, outputs);
  assert.ok(geometry.type === "mesh");
  const [smile, stretch, ...more] = geometry.mesh.targets!;
  assert.deepEqual([smile!.name, stretch!.name, more.length], ["smile", "#scale.y chest", 0]);
  assert.deepEqual([...stretch!.positions], [0, 2, 0, 0, 0, 0, 0, 4, 0]);
  // Stretched along y by `1 + w`, a normal goes to the direction of `n + w (nx, 0, nz)`.
  assert.deepEqual([...stretch!.normals!].map((value) => value + 0), [0, 0, 1, 0, 0, 0, 1, 0, 0]);
  // The places are the array of the mesh of the model itself.
  assert.equal(geometry.mesh.positions, mesh.positions);
  assert.equal(mesh.targets!.length, 1);
  assert.deepEqual([...mesh.positions], PLACES);

  for (const [part, asked] of [
    [skinned, [scaleOf("tail", "x")]], [partOf(mesh, "chest"), outputs], [partOf({ ...mesh, skin: null }), outputs],
  ] as const)
    assert.equal(addSkinScaleTargets(part, asked), part);
});

test("a skin that is scaled unevenly keeps the direction of its normals", (): void => {
  const normals: number[] = [1, 2, 4];
  const skinned: IAutoMovieModelPart = partOf({ positions: [1, 1, 1], normals, uvs: null, indices: null, skin: { joints: [] } });
  const values: Readonly<Record<string, number>> = { in: 0.5, out: -0.25 };
  const all = [["in", "x", 1], ["out", "y", 2], ["in", "z", 1], ["out", "z", 1]] as const;
  // One axis, two axes, and all three with two channels on the last one.
  for (const count of [1, 2, 4]) {
    const asked = all.slice(0, count);
    const { geometry }: IAutoMovieModelPart = addSkinScaleTargets(skinned, asked.map(([channel, axis, factor]) =>
      ({ channel, factor, to: { type: "scale", part: "chest", axis } })));
    assert.ok(geometry.type === "mesh");
    const scaleOn = (axis: string): number =>
      asked.reduce((sum, [channel, own, factor]) => own === axis ? sum + factor * values[channel]! : sum, 1);
    const place: number[] = [1, 1, 1];
    const normal: number[] = [...normals];
    for (const target of geometry.mesh.targets!) {
      const share: number = target.weight
        ? target.weight.factors.reduce((product, { coordinate }) => product * values[coordinate.of]!, 1)
        : scaleOn(target.name.slice("#scale.".length)[0]!) - 1;
      for (let axis: number = 0; axis < 3; ++axis) {
        place[axis]! += share * target.positions[axis]!;
        normal[axis]! += share * target.normals![axis]!;
      }
    }
    const scales: number[] = ["x", "y", "z"].map(scaleOn);
    assert.deepEqual(place, scales);
    // The way of a face turns by the inverse scales.
    const wanted: number[] = normals.map((value, axis) => value / scales[axis]!);
    for (let axis: number = 0; axis < 3; ++axis)
      assert.ok(
        Math.abs(normal[axis]! / Math.hypot(...normal) - wanted[axis]! / Math.hypot(...wanted)) < 1e-12,
        `${count} scales, axis ${axis}`,
      );
  }
});
