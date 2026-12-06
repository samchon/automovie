import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { pawEquineHoofRows } from "./pawEquineHoofRows";

/** A body whose proxy centre of mass sits 1 m above the trunk origin. */
const BODY: IEquineBodyPosePrepared<string, string> = {
  chains: { leftFore: [], rightFore: [], leftHind: [], rightHind: [] },
  centre: { x: 0, y: 1, z: 0 },
  trunk: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  chain: (): readonly IAutoMovieVector3[] => [],
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

/** Square hooves under an unturned trunk, facing +Z. */
const START: IEquineStanceRowsState = {
  trunk: {
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    translation: { x: 0, y: 0, z: 0 },
  },
  anchors: {
    leftFore: { x: 0.25, y: 0, z: 0.625 },
    rightFore: { x: -0.25, y: 0, z: 0.625 },
    leftHind: { x: 0.25, y: 0, z: -0.625 },
    rightHind: { x: -0.25, y: 0, z: -0.625 },
  },
};

function paw(strokes: number): AutoMovieArchetypeEquineComfortCue.IPaw {
  return {
    kind: "paw",
    side: "left",
    strokes,
    from: 0,
    entry: 0.5,
    hold: 2,
    exit: 0.5,
  };
}

/** The left fore's anchor in a goal. */
function hoof(goal: IEquineBodyPoseGoal): IAutoMovieVector3 {
  const limb: EquineBodyPoseLimb = goal.limbs.leftFore;
  if (limb.kind !== "placed") return assert.fail("the pawing hoof folded");
  return limb.anchor;
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(
      actual.x - expected.x,
      actual.y - expected.y,
      actual.z - expected.z,
    ) < 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("pawEquineHoofRows", (): void => {
  test("refuses strokes that are not a positive whole number", (): void => {
    for (const strokes of [0, -1, 2.5])
      assert.throws(
        (): IEquineStanceRowsPlan => pawEquineHoofRows(BODY, START, paw(strokes)),
        RangeError,
      );
  });

  const plan: IEquineStanceRowsPlan = pawEquineHoofRows(BODY, START, paw(2));
  // The drag point lies 0.08 m behind the hoof's place, the reach 0.12 m ahead.
  const back: IAutoMovieVector3 = { x: 0.25, y: 0, z: 0.545 };
  const front: IAutoMovieVector3 = { x: 0.25, y: 0, z: 0.745 };

  test("settles the trunk 0.02 m as it moves the weight, and returns to its start", (): void => {
    assert.equal(plan.end, START);
    const [load, middle, end] = plan.keys;
    assert.equal(plan.keys.length, 3);
    assert.equal(load, 0.35);
    assert.ok(middle !== undefined && Math.abs(middle - 0.675) < 1e-15);
    assert.equal(end, 1);
    assert.equal(plan.goal(0.35).trunk.translation.y, -0.02);
    near(hoof(plan.goal(0.35)), START.anchors.leftFore);
  });

  test("ends the entry with the hoof on the drag point", (): void => {
    near(hoof(plan.goal(1)), back);
  });

  test("strokes forward on a lifted arc and scrapes back along the floor once per period", (): void => {
    const hold: IEquineStanceRowsPlan["hold"] = plan.hold;
    if (hold === undefined) return assert.fail("pawing holds no strokes");
    // Two strokes over 2 s: a 1 s period, the reach at its middle.
    near(hoof(hold(0)), back);
    near(hoof(hold(0.25)), { x: 0.25, y: 0.12, z: 0.645 });
    near(hoof(hold(0.5)), front);
    near(hoof(hold(0.75)), { x: 0.25, y: 0, z: 0.645 });
    near(hoof(hold(1)), back);
    near(hoof(hold(1.5)), front);
    near(hoof(hold(2)), back);
  });
});
