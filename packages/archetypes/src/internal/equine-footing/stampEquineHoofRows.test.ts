import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { stampEquineHoofRows } from "./stampEquineHoofRows";

import { EQUINE_STANCE_MARGIN } from "./EQUINE_STANCE_MARGIN";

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

const CUE: AutoMovieArchetypeEquineComfortCue.IStamp = {
  kind: "stamp",
  limb: "leftFore",
  from: 0,
  entry: 0.5,
  hold: 0,
  exit: 0.5,
};

describe("stampEquineHoofRows", (): void => {
  const plan: IEquineStanceRowsPlan = stampEquineHoofRows(BODY, START, CUE);

  test("returns to its start, lifting the hoof once the weight has moved", (): void => {
    assert.equal(plan.end, START);
    assert.deepEqual(plan.keys, [0.35, 1]);
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    for (const event of plan.events)
      assert.ok(Math.abs(share(event.time) - 0.35) < 1e-9, event.label);
    assert.deepEqual(
      plan.events.map(
        (event: IEquineStanceRowsEvent): [string, boolean] => [
          event.label,
          event.entry,
        ],
      ),
      [
        ["leftForeOff", true],
        ["leftForeOn", false],
      ],
    );
  });

  test("first carries the centre the margin inside the three hooves that stay", (): void => {
    const loaded: AutoMovieArchetypeFrame.IMotion = plan.goal(0.35).trunk;
    // The centre stood on the diagonal 1.25 x + 0.5 z = 0 from the right fore
    // to the left hind.
    const { x, y, z }: IAutoMovieVector3 = loaded.translation;
    assert.equal(y, 0);
    assert.ok(
      Math.abs(-(1.25 * x + 0.5 * z) / Math.hypot(1.25, 0.5) - EQUINE_STANCE_MARGIN) <
        1e-15,
    );
    const start: IEquineBodyPoseGoal = plan.goal(0);
    assert.deepEqual(start.trunk.translation, { x: 0, y: 0, z: 0 });
    assert.deepEqual(plan.goal(0.35).limbs.leftFore, {
      kind: "placed",
      anchor: START.anchors.leftFore,
      fold: 0,
    });
  });

  test("lifts the hoof straight up to the stamp's height over the rest of the entry", (): void => {
    const lifted: IEquineBodyPoseGoal = plan.goal(1);
    assert.deepEqual(lifted.limbs.leftFore, {
      kind: "placed",
      anchor: { x: 0.25, y: 0.12, z: 0.625 },
      fold: 0,
    });
    assert.deepEqual(lifted.limbs.rightHind, {
      kind: "placed",
      anchor: START.anchors.rightHind,
      fold: 0,
    });
    assert.deepEqual(lifted.trunk, plan.goal(0.35).trunk);
  });
});
