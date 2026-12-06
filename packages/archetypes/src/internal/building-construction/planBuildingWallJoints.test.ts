import type { IAutoMovieProfilePoint, IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IBuildingWallsWall } from "./IBuildingWallsWall";
import { planBuildingWallJoints } from "./planBuildingWallJoints";

function wall(from: IAutoMovieProfilePoint, to: IAutoMovieProfilePoint): IBuildingWallsWall {
  return { key: `${from.x},${from.y}:${to.x},${to.y}`, from, to, left: "room", right: null, openings: [] };
}

function area(hull: readonly IAutoMovieVector3[]): number {
  let twice: number = 0;
  hull.forEach((a: IAutoMovieVector3, i: number): void => {
    const b: IAutoMovieVector3 | undefined = hull[(i + 1) % hull.length];
    if (b !== undefined) twice += a.x * b.z - b.x * a.z;
  });
  return Math.abs(twice) / 2;
}

test("trims both walls of a right-angle corner by half the thickness and fills the corner", (): void => {
  const h: number = 0.1;
  const joints = planBuildingWallJoints([wall({ x: 0, y: 0 }, { x: 4, y: 0 }), wall({ x: 4, y: 0 }, { x: 4, y: 3 })], 2 * h);
  assert.deepEqual(joints.trims, [
    { from: 0, to: h },
    { from: h, to: 0 },
  ]);
  assert.equal(joints.hulls.length, 1);
  const [joint] = joints.hulls;
  assert.equal(joint?.key, "4,0");
  assert.ok(joint);
  const xs: number[] = joint.hull.map((p): number => p.x);
  const zs: number[] = joint.hull.map((p): number => p.z);
  assert.ok(nclose(Math.min(...xs), 4 - h, 1e-12) && nclose(Math.max(...xs), 4 + h, 1e-12));
  assert.ok(nclose(Math.min(...zs), -h, 1e-12) && nclose(Math.max(...zs), h, 1e-12));
  // The end faces and trimmed caps bound the 2h square less the outside
  // corner's bevel, a right triangle with legs h.
  assert.ok(nclose(area(joint.hull), 3.5 * h * h, 1e-12), String(area(joint.hull)));
});

test("leaves collinear walls and free ends untrimmed without a joint", (): void => {
  const joints = planBuildingWallJoints([wall({ x: 0, y: 0 }, { x: 2, y: 0 }), wall({ x: 2, y: 0 }, { x: 4, y: 0 })], 0.2);
  assert.equal(joints.trims[0], undefined);
  assert.equal(joints.trims[1], undefined);
  assert.deepEqual(joints.hulls, []);
});

test("trims an acute corner by the half-angle miter cot(theta / 2) times half the thickness", (): void => {
  const h: number = 0.1;
  const joints = planBuildingWallJoints(
    [wall({ x: 0, y: 0 }, { x: 1, y: 0 }), wall({ x: 0, y: 0 }, { x: 0.5, y: Math.sqrt(3) / 2 })],
    2 * h,
  );
  const miter: number = h * Math.sqrt(3);
  assert.ok(nclose(joints.trims[0]?.from ?? NaN, miter, 1e-12), JSON.stringify(joints.trims));
  assert.ok(nclose(joints.trims[1]?.from ?? NaN, miter, 1e-12), JSON.stringify(joints.trims));
  assert.equal(joints.trims[0]?.to, 0);
});

test("trims every wall of a T junction by half the thickness", (): void => {
  const h: number = 0.075;
  const joints = planBuildingWallJoints(
    [wall({ x: 0, y: 0 }, { x: 2, y: 0 }), wall({ x: 2, y: 0 }, { x: 4, y: 0 }), wall({ x: 2, y: 0 }, { x: 2, y: 3 })],
    2 * h,
  );
  assert.deepEqual(joints.trims, [
    { from: 0, to: h },
    { from: h, to: 0 },
    { from: h, to: 0 },
  ]);
  assert.deepEqual(
    joints.hulls.map((joint): string => joint.key),
    ["2,0"],
  );
});
