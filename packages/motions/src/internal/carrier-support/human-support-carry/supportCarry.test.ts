import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { blend } from "./blend";
import { posture } from "./posture";
import { prepareOf } from "./prepareOf";
import { transformPosture } from "./transformPosture";
import { yawOf } from "./yawOf";

/** Rounding of a few rotations, metres and degrees. */
const ROUNDING: number = 1e-9;

/** The quarter turn to the left about world up. */
const QUARTER = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
  90,
);

/** A bench at x = 1 m that moves to x = 3 m and turns a quarter by 2 s. */
function bench(second: number): IAutoMovieRigidTransform {
  return second === 0
    ? { position: { x: 1, y: 0, z: 0 }, rotation: AutoMovieEngineQuaternion.identity() }
    : { position: { x: 3, y: 0, z: 0 }, rotation: QUARTER };
}

/** Assert two points agree within the rounding. */
function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(
      Math.abs(actual[axis] - expected[axis]) <= ROUNDING,
      `${axis}: ${actual[axis]} vs ${expected[axis]}`,
    );
}

describe("prepareOf", () => {
  test("carries a point on the support through its translation and turn", () => {
    // A point 0.5 m ahead (+z) of the bench ends 0.5 m along +x after the
    // quarter turn about +y, which maps +z to +x.
    const carry: IAutoMovieMotionHumanSupportCarry.ICarry = prepareOf(
      bench(0),
      bench,
    )(2);
    near(carry.point({ x: 1, y: 0, z: 0.5 }), { x: 3.5, y: 0, z: 0 });
    assert.ok(Math.abs(carry.yaw - 90) <= ROUNDING);
  });

  test("reads the support frame once per carry and never when the caller holds it", () => {
    let reads: number = 0;
    const counted = (second: number): IAutoMovieRigidTransform => {
      ++reads;
      return bench(second);
    };
    const read = prepareOf(bench(0), counted);
    assert.equal(reads, 0);
    for (const second of [2, 0, 2, 1, 0]) read(second);
    assert.equal(reads, 5);
    for (const second of [2, 0, 2]) read(second, bench(second));
    assert.equal(reads, 5);
    near(read(2, bench(2)).point({ x: 1, y: 0, z: 0.5 }), { x: 3.5, y: 0, z: 0 });
  });
});

describe("blend", () => {
  const still = prepareOf(bench(0), bench)(0);
  const moved = prepareOf(bench(0), bench)(2);
  const origin: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

  test("returns the exact end carries at weights zero and one", () => {
    assert.equal(blend(still, moved, origin, 0), still);
    assert.equal(blend(still, moved, origin, 1), moved);
  });

  test("interpolates the anchor and takes half the shortest turn halfway", () => {
    const half = blend(still, moved, origin, 0.5);
    near(half.point(origin), { x: 2, y: 0, z: 0 });
    assert.ok(Math.abs(half.yaw - 45) <= ROUNDING);
  });
});

describe("posture", () => {
  test("carries the root, heading and free goals but keeps a goal on a bone", () => {
    const carry = prepareOf(bench(0), bench)(2);
    const planned: IAutoMovieMotionHumanPosture = {
      root: { x: 1, y: 0.9, z: 0.5 },
      yaw: 10,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {
        leftLeg: { point: { x: 1, y: 0.08, z: 0.5 }, bend: { x: 1, y: 0.5, z: 0.8 } },
        rightArm: {
          point: { x: 1, y: 1.3, z: 0.6 },
          bend: { x: 1, y: 1.1, z: 0.4 },
          on: "chest",
        },
      },
    };
    const carried = posture(carry, planned);
    near(carried.root, { x: 3.5, y: 0.9, z: 0 });
    assert.ok(Math.abs(carried.yaw - 100) <= ROUNDING);
    near(carried.limbs.leftLeg!.point, { x: 3.5, y: 0.08, z: 0 });
    // The bend at z = 0.8 lies 0.8 m ahead of the origin, so it lands 0.8 m
    // along +x of the moved origin.
    near(carried.limbs.leftLeg!.bend, { x: 3.8, y: 0.5, z: 0 });
    assert.equal(carried.limbs.rightArm, planned.limbs.rightArm);
    assert.ok(!("leftArm" in carried.limbs) && !("rightLeg" in carried.limbs));
  });

  test("turns a free goal's rotation with the carry", () => {
    const carry = prepareOf(bench(0), bench)(2);
    const carried = posture(carry, {
      root: { x: 1, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {
        leftArm: {
          point: { x: 1, y: 1, z: 0 },
          bend: { x: 1, y: 1, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    });
    assert.ok(
      AutoMovieEngineQuaternion.angle(carried.limbs.leftArm!.rotation!, QUARTER) <=
        ROUNDING,
    );
  });
});

describe("yawOf", () => {
  test("reads the turn about world up in degrees", () => {
    const about = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    for (const degrees of [0, 90, -135, 179])
      assert.ok(Math.abs(yawOf(about(degrees)) - degrees) <= ROUNDING);
  });

  test("ignores a pitch that keeps the heading", () => {
    // Pitching about +x tilts +z within the y-z plane, so its heading stays 0.
    const pitched = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30);
    assert.ok(Math.abs(yawOf(pitched)) <= ROUNDING);
  });
});

describe("transformPosture", () => {
  const rest: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };

  test("applies the transform to full and selective reads, each read once", () => {
    let full: number = 0;
    let selective: number = 0;
    let prepared: number = 0;
    const plan: Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> = {
      posture: () => {
        ++full;
        return rest;
      },
      preparePosture: () => {
        ++prepared;
        return () => {
          ++selective;
          return rest;
        };
      },
    };
    const raised = transformPosture(plan, (posture, t) => ({
      ...posture,
      root: { ...posture.root, y: posture.root.y + t },
    }));
    assert.equal(raised.posture(2).root.y, 3);
    const read = raised.preparePosture!(["root"]);
    assert.equal(prepared, 1);
    for (const t of [1, 0, 1]) assert.equal(read(t).root.y, 1 + t);
    assert.deepEqual([full, selective, prepared], [1, 3, 1]);
  });

  test("keeps a plan without selective reads without one", () => {
    const transformed = transformPosture({ posture: () => rest }, (posture) => posture);
    assert.ok(!("preparePosture" in transformed));
  });
});
