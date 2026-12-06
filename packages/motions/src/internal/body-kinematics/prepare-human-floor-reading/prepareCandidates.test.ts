import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ICandidate } from "./ICandidate";
import { prepareCandidates } from "./prepareCandidates";

describe("prepareCandidates", () => {
  const base = {
    id: "shape",
    material: "skin",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  // A quarter turn about +z carries +y onto -x.
  const quarter: IAutoMovieQuaternion = {
    x: 0,
    y: 0,
    z: Math.SQRT1_2,
    w: Math.SQRT1_2,
  };
  const centre: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };

  function close(actual: ICandidate[], expected: ICandidate[]): void {
    assert.equal(actual.length, expected.length);
    actual.forEach((candidate: ICandidate, index: number): void => {
      assert.equal(candidate.lift, expected[index]!.lift);
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(
          Math.abs(candidate.point[axis] - expected[index]!.point[axis]) <
            1e-12,
          `${index}.${axis}`,
        );
    });
  }

  test("reads a sphere as its centre lifted by its radius", () => {
    const read = prepareCandidates({ ...base, kind: "sphere", radius: 0.1 });
    assert.deepEqual(read(centre, quarter), [{ point: centre, lift: 0.1 }]);
  });

  test("reads a capsule as its two end centres, turned, lifted by its radius", () => {
    const read = prepareCandidates({
      ...base,
      kind: "capsule",
      radius: 0.05,
      halfLength: 0.2,
    });
    close(read(centre, identity), [
      { point: { x: 1, y: 1.8, z: 3 }, lift: 0.05 },
      { point: { x: 1, y: 2.2, z: 3 }, lift: 0.05 },
    ]);
    close(read(centre, quarter), [
      { point: { x: 1.2, y: 2, z: 3 }, lift: 0.05 },
      { point: { x: 0.8, y: 2, z: 3 }, lift: 0.05 },
    ]);
  });

  test("reads a box as its eight turned corners, unlifted", () => {
    const read = prepareCandidates({
      ...base,
      kind: "box",
      halfExtents: { x: 0.1, y: 0.2, z: 0.3 },
    });
    const corners: ICandidate[] = [];
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        for (const z of [-1, 1])
          corners.push({
            point: { x: 1 + 0.1 * x, y: 2 + 0.2 * y, z: 3 + 0.3 * z },
            lift: 0,
          });
    close(read(centre, identity), corners);
    close(
      read(centre, quarter),
      corners.map(({ point }: ICandidate): ICandidate => ({
        point: {
          x: 1 - (point.y - 2),
          y: 2 + (point.x - 1),
          z: point.z,
        },
        lift: 0,
      })),
    );
  });
});
