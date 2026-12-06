import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { spinEquineStanceMoves } from "./spinEquineStanceMoves";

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

function spin(
  degrees: number,
  about?: AutoMovieArchetypeEquineStanceCue.Pivot,
): AutoMovieArchetypeEquineStanceCue.ISpin {
  return {
    kind: "spin",
    degrees,
    ...(about === undefined ? {} : { about }),
    from: 0,
    entry: 2,
    hold: 0,
    exit: 0.5,
  };
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    AutoMovieEngineVector3.distance(actual, expected) < 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("spinEquineStanceMoves", (): void => {
  test("turns every hoof a quarter turn about the middle of the hinds", (): void => {
    // About (0, 0, −0.625), +90 about up carries (x, z) offsets to (z, −x).
    const plan: IEquineStanceRowsPlan = spinEquineStanceMoves(
      BODY,
      START,
      spin(90),
    );
    near(plan.end.anchors.leftFore, { x: 1.25, y: 0, z: -0.875 });
    near(plan.end.anchors.rightFore, { x: 1.25, y: 0, z: -0.375 });
    near(plan.end.anchors.leftHind, { x: 0, y: 0, z: -0.875 });
    near(plan.end.anchors.rightHind, { x: 0, y: 0, z: -0.375 });
    near(
      AutoMovieEngineQuaternion.rotateVector(plan.end.trunk.rotation, {
        x: 0,
        y: 0,
        z: 1,
      }),
      { x: 1, y: 0, z: 0 },
    );
    const settled: IEquineBodyPoseGoal = plan.goal(2);
    assert.deepEqual(settled.trunk.rotation, plan.end.trunk.rotation);
    near(settled.trunk.translation, plan.end.trunk.translation);
  });

  test("turns about the middle of all four hooves on the centre", (): void => {
    const plan: IEquineStanceRowsPlan = spinEquineStanceMoves(
      BODY,
      START,
      spin(-180, "centre"),
    );
    near(plan.end.anchors.leftFore, { x: -0.25, y: 0, z: -0.625 });
    near(plan.end.anchors.rightHind, { x: 0.25, y: 0, z: 0.625 });
    near(plan.end.trunk.translation, { x: 0, y: 0, z: 0 });
  });

  test("steps in increments of at most 15 degrees, the outside fore first", (): void => {
    // 20 degrees takes two increments of four steps each.
    const plan: IEquineStanceRowsPlan = spinEquineStanceMoves(
      BODY,
      START,
      spin(20),
    );
    assert.equal(plan.keys.length, 2 * 4 + 2);
    assert.deepEqual(plan.keys.slice(-2), [1, 2]);
    assert.deepEqual(
      plan.events
        .filter((event: IEquineStanceRowsEvent): boolean =>
          event.label.endsWith("Off"),
        )
        .map((event: IEquineStanceRowsEvent): string => event.label),
      [
        "rightForeOff",
        "leftForeOff",
        "rightHindOff",
        "leftHindOff",
        "rightForeOff",
        "leftForeOff",
        "rightHindOff",
        "leftHindOff",
      ],
    );
    // Halfway through the first increment's second step, the left fore is
    // off the floor between its anchors.
    const raised: IEquineBodyPoseGoal = plan.goal((1 + 0.675) / 8);
    const limb: EquineBodyPoseLimb = raised.limbs.leftFore;
    if (limb.kind !== "placed") return assert.fail("the stepping hoof folded");
    assert.ok(limb.anchor.y > 0);
  });
});
