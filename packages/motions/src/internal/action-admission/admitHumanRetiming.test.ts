import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanRetiming } from "./admitHumanRetiming";

const LAUNCH: IAutoMovieMotionPropLaunch = {
  prop: "ball",
  time: 0.4,
  point: { x: 0, y: 1.2, z: 0 },
  velocity: { x: 0, y: 3, z: 2 },
};

const CAUGHT_HOLD: IAutoMovieMotionHumanPreparedHold = {
  side: "right",
  prop: "ball",
  start: 0.5,
  caught: {
    launch: LAUNCH,
    matches: (_frame: IAutoMovieRigidTransform): boolean => true,
  },
};

const CONSTANT_FORCE: IAutoMovieMotionHumanForceSustainedInput = {
  kind: "sustained",
  subject: "partner",
  at: "wristRight",
  start: 0.2,
  end: 0.8,
  force: { x: 0, y: 0, z: 50 },
};

const FUNCTION_FORCE: IAutoMovieMotionHumanForceSustainedInput = {
  ...CONSTANT_FORCE,
  force: (_seconds: number) => ({ x: 0, y: 0, z: 50 }),
};

const RULE_FORCE: IAutoMovieMotionHumanForceSustainedInput = {
  ...CONSTANT_FORCE,
  force: {
    type: "rule",
    read: (_seconds: number) => ({ x: 0, y: 0, z: 50 }),
  },
};

describe("admitHumanRetiming", () => {
  test("admits pure translation of launched or caught props and arbitrary retiming of constant forces", () => {
    assert.doesNotThrow(() =>
      admitHumanRetiming(prepareHumanPart({ launches: [LAUNCH] }), {
        offset: 1.5,
        scale: 1,
        sourceEnd: 1,
        targetEnd: 1,
      }),
    );
    assert.doesNotThrow(() =>
      admitHumanRetiming(prepareHumanPart({ holds: [CAUGHT_HOLD] }), {
        offset: -0.5,
        scale: 1,
        sourceEnd: 1,
        targetEnd: 1,
      }),
    );
    assert.doesNotThrow(() =>
      admitHumanRetiming(prepareHumanPart({ forces: [CONSTANT_FORCE] }), {
        offset: 2,
        scale: 1.5,
        sourceEnd: 1,
        targetEnd: 1.5,
      }),
    );
    assert.doesNotThrow(() =>
      admitHumanRetiming(
        prepareHumanPart({ forces: [FUNCTION_FORCE, RULE_FORCE] }),
        { offset: 0, scale: 1, sourceEnd: 1, targetEnd: 1 },
      ),
    );
  });

  test("refuses time-scaling a part with a launch or a staged catch", () => {
    for (const part of [
      prepareHumanPart({ launches: [LAUNCH] }),
      prepareHumanPart({ holds: [CAUGHT_HOLD] }),
    ])
      assert.throws(
        () =>
          admitHumanRetiming(part, {
            offset: 0,
            scale: 1.25,
            sourceEnd: 1,
            targetEnd: 1.25,
          }),
        {
          name: "HumanRefusal",
          kind: "rule",
          axis: "scale",
          value: 1.25,
          feasible: { kind: "range", minimum: 1, maximum: 1, unit: "" },
        },
      );
  });

  test("refuses any offset or scale on a function-valued or rule-valued force", () => {
    for (const force of [FUNCTION_FORCE, RULE_FORCE])
      for (const retiming of [
        { offset: 0.25, scale: 1, sourceEnd: 1, targetEnd: 1 },
        { offset: 0, scale: 0.8, sourceEnd: 1, targetEnd: 0.8 },
      ])
        assert.throws(
          () => admitHumanRetiming(prepareHumanPart({ forces: [force] }), retiming),
          {
            name: "HumanRefusal",
            kind: "rule",
            axis: "offset",
            value: retiming.offset,
            feasible: { kind: "range", minimum: 0, maximum: 0, unit: "s" },
          },
        );
  });
});
