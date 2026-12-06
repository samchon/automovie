import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieTessellation } from "@automovie/interface";
import { box } from "./box";

function signedVolume(mesh: IAutoMovieTessellation): number {
  let six: number = 0;
  const p = (i: number): number[] => mesh.positions.slice(3 * i, 3 * i + 3);
  for (let t: number = 0; t < mesh.indices.length; t += 3) {
    const [a, b, c] = [p(mesh.indices[t]!), p(mesh.indices[t + 1]!), p(mesh.indices[t + 2]!)];
    six += a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) - a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) + a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!);
  }
  return six / 6;
}

describe("box", () => {
  test("centres a closed outward box of the given extents with four flat-shaded corners per face", () => {
    const mesh: IAutoMovieTessellation = box(2, 4, 6);
    assert.equal(mesh.positions.length, 6 * 4 * 3);
    assert.equal(mesh.indices.length, 36);
    assert.equal(signedVolume(mesh), 48);
    for (let vertex: number = 0; vertex < 24; ++vertex) {
      const point: number[] = mesh.positions.slice(3 * vertex, 3 * vertex + 3);
      const normal: number[] = mesh.normals.slice(3 * vertex, 3 * vertex + 3);
      // Each corner lies on the face plane its normal names.
      const axis: number = normal.findIndex((n: number) => n !== 0);
      assert.equal(point[axis], normal[axis]! * [1, 2, 3][axis]!);
    }
  });

  test("winds every face so its triangles face along its normal", () => {
    const mesh: IAutoMovieTessellation = box(1, 1, 1);
    for (let t: number = 0; t < mesh.indices.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k: number) => mesh.positions.slice(3 * mesh.indices[t + k]!, 3 * mesh.indices[t + k]! + 3));
      const u: number[] = [b![0]! - a![0]!, b![1]! - a![1]!, b![2]! - a![2]!];
      const w: number[] = [c![0]! - a![0]!, c![1]! - a![1]!, c![2]! - a![2]!];
      const n: number[] = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
      const declared: number[] = mesh.normals.slice(3 * mesh.indices[t]!, 3 * mesh.indices[t]! + 3);
      assert.ok(n[0]! * declared[0]! + n[1]! * declared[1]! + n[2]! * declared[2]! > 0);
    }
  });
});
