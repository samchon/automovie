import type { IAutoMovieSoftBodyResolvedCapsule } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareEscapeCapsule } from "./prepareEscapeCapsule";

const upright: IAutoMovieSoftBodyResolvedCapsule = {
  id: "shin",
  from: { x: 0, y: 0, z: 0 },
  to: { x: 0, y: 4, z: 0 },
  radius: 1,
};

function escaped(
  capsule: IAutoMovieSoftBodyResolvedCapsule,
  point: [number, number, number],
): number[] {
  const predicted: Float64Array = Float64Array.from(point);
  prepareEscapeCapsule(capsule)(predicted, 0);
  return Array.from(predicted);
}

test("pushes a particle radially from the nearest axis point", () => {
  assert.deepEqual(escaped(upright, [0.5, 2, 0]), [1, 2, 0]);
  assert.deepEqual(escaped(upright, [0, 4.5, 0]), [0, 5, 0]);
  assert.deepEqual(escaped(upright, [0, -0.25, 0]), [0, -1, 0]);
});

test("leaves a particle on or outside the capsule where it is", () => {
  assert.deepEqual(escaped(upright, [1, 2, 0]), [1, 2, 0]);
  assert.deepEqual(escaped(upright, [2, 2, 2]), [2, 2, 2]);
});

test("escapes an on-axis particle across the least-aligned cardinal axis", () => {
  // The axis is +y; crossing it with +x gives -z.
  assert.deepEqual(escaped(upright, [0, 2, 0]), [0, 2, -1]);
  // A degenerate capsule is a sphere; its centre escapes upward.
  assert.deepEqual(
    escaped({ ...upright, to: { x: 0, y: 0, z: 0 } }, [0, 0, 0]),
    [0, 1, 0],
  );
});

test("reports each push to the capsule, and its arm to the spatial reader", () => {
  const pushes: unknown[][] = [];
  const predicted: Float64Array = Float64Array.from([5, 5, 5, 0.5, 2, 0]);
  prepareEscapeCapsule(upright, (...args): void => void pushes.push(args))(
    predicted,
    3,
  );
  prepareEscapeCapsule(upright, (...args): void => void pushes.push(args))(
    predicted,
    3,
  );
  assert.deepEqual(pushes, [["shin", 1, 0.5, 0, 0]]);

  const arms: unknown[][] = [];
  const spatial: Float64Array = Float64Array.from([0, 3, 0.5]);
  prepareEscapeCapsule(upright, undefined, (...args): void =>
    void arms.push(args),
  )(spatial, 0);
  // Pushed to (0, 3, 1); the capsule's midpoint is (0, 2, 0).
  assert.deepEqual(arms, [["shin", 0, 0, 0, 0.5, 0, 1, 1]]);
});
