import type { IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { kneePlacement } from "./kneePlacement";

describe("kneePlacement", () => {
  const bones = (points: IAutoMovieVector3[]): IAutoMovieResolvedBones =>
    points.map((worldPosition) => ({ worldPosition })) as unknown as IAutoMovieResolvedBones;
  // The near leg's hip at the origin over a 0.5 m thigh; another limb beside it reaching 1 m.
  const resolved = bones([
    { x: 0, y: 0, z: 0 },
    { x: 0, y: -0.5, z: 0 },
    { x: 0.2, y: 0, z: 0 },
    { x: 0.2, y: -0.5, z: 0 },
    { x: 0.2, y: -1, z: 0 },
  ]);
  type Near = Parameters<typeof kneePlacement>[1];
  type Moved = Parameters<typeof kneePlacement>[3][number];
  const near = { startAt: 0, middleAt: 1, endAt: 1 } as unknown as Near;
  const other = { startAt: 2, middleAt: 3, endAt: 4 } as unknown as Near;
  const moved = (correction: IAutoMovieVector3): Moved => ({ effector: { limb: other }, correction }) as unknown as Moved;
  const knee: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

  test("moves the hip to a thigh's length from the placed knee, toward where it was", () => {
    assert.ok(vclose(kneePlacement(resolved, near, knee, [])!, { x: 0, y: -0.5, z: 0 }, 1e-15));
  });

  test("ignores another limb whose end stays within its reach", () => {
    assert.ok(vclose(kneePlacement(resolved, near, knee, [moved({ x: 0, y: 0, z: 0 })])!, { x: 0, y: -0.5, z: 0 }, 1e-15));
  });

  test("gives no seed when another limb's end lies out of reach of every hip place", () => {
    assert.equal(kneePlacement(resolved, near, knee, [moved({ x: 0, y: 5, z: 0 })]), undefined);
  });

  test("gives no seed for a thigh of no length", () => {
    assert.equal(kneePlacement(bones([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }]), near, knee, []), undefined);
  });
});
