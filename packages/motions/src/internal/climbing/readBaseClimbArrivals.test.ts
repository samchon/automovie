import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";

import { readBaseClimbArrivals } from "./readBaseClimbArrivals";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

describe("readBaseClimbArrivals", () => {
  test("converts positive-start hand and foot contact shares into sorted action seconds while ignoring entry plants and trunk contacts", () => {
    const plan: IHumanPlan = {
      end: 4,
      events: [],
      posture: (): IAutoMovieMotionHumanPosture => POSTURE,
      contacts: [
        { part: "leftFoot", kind: "plant", start: 0, end: 0.5, support: { kind: "ground" } },
        { part: "rightHand", kind: "grip", start: 0.6, end: 1, support: { kind: "ground" } },
        { part: "seat", kind: "bear", start: 0.3, end: 0.8, support: { kind: "ground" } },
        { part: "leftHand", kind: "grip", start: 0.25, end: 0.75, support: { kind: "ground" } },
        { part: "rightFoot", kind: "plant", start: 0.45, end: 1, support: { kind: "ground" } },
      ],
    };

    assert.deepEqual(readBaseClimbArrivals(plan), [1.0, 1.8, 2.4]);
  });
});
