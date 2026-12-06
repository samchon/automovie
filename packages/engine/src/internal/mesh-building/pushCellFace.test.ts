import type { IAutoMovieTessellation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pushCellFace } from "./pushCellFace";

const MIN: readonly [number, number, number] = [0, 0, 0];
const MAX: readonly [number, number, number] = [1, 2, 3];

describe("pushCellFace", (): void => {
  test("appends four corners on the face plane wound counter-clockwise from outside", (): void => {
    for (const axis of [0, 1, 2] as const)
      for (const outward of [1, -1] as const) {
        const target: IAutoMovieTessellation = { positions: [], normals: [], indices: [] };
        pushCellFace(target, MIN, MAX, axis, outward);
        const plane: number = outward === 1 ? MAX[axis] : MIN[axis];
        const corner = (i: number): number[] => target.positions.slice(3 * i, 3 * i + 3);
        assert.equal(target.positions.length, 12);
        for (let i: number = 0; i < 4; ++i) assert.equal(corner(i)[axis], plane, `axis ${axis} ${outward} corner ${i}`);
        const normal: number[] = [0, 0, 0];
        normal[axis] = outward;
        assert.deepEqual(target.normals, [...normal, ...normal, ...normal, ...normal]);
        assert.deepEqual(target.indices, [0, 1, 2, 0, 2, 3]);
        // The first triangle's right-hand normal is the outward normal times twice its area.
        const [a, b, c] = [corner(0), corner(1), corner(2)];
        const ab: number[] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
        const ac: number[] = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
        const cross: number[] = [ab[1]! * ac[2]! - ab[2]! * ac[1]!, ab[2]! * ac[0]! - ab[0]! * ac[2]!, ab[0]! * ac[1]! - ab[1]! * ac[0]!];
        const area: number = (MAX[(axis + 1) % 3]! - MIN[(axis + 1) % 3]!) * (MAX[(axis + 2) % 3]! - MIN[(axis + 2) % 3]!);
        assert.deepEqual(cross.map((v: number): number => v + 0), normal.map((v: number): number => v * area + 0), `axis ${axis} ${outward}`);
      }
  });

  test("indexes after the corners already in the target", (): void => {
    const target: IAutoMovieTessellation = { positions: [9, 9, 9, 8, 8, 8], normals: [0, 0, 1, 0, 0, 1], indices: [] };
    pushCellFace(target, MIN, MAX, 2, 1);
    assert.deepEqual(target.indices, [2, 3, 4, 2, 4, 5]);
    assert.deepEqual(target.positions.slice(6, 9), [0, 0, 3]);
  });
});
