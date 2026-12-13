import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { movingSupportRide } from "./movingSupportRide";

const FERRY: IAutoMovieMotionHumanProp = {
  subject: "ferry",
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  points: {},
  affordances: [],
};

describe("movingSupportRide", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const deckSupports: IAutoMovieMotionHumanEntryState["supports"] = [
    { part: "leftFoot" as const, kind: "plant" as const, support: { kind: "prop" as const, subject: "ferry", point: "deck" } },
    { part: "rightFoot" as const, kind: "plant" as const, support: { kind: "prop" as const, subject: "ferry", point: "deck" } },
  ];

  test("rides a named carrier with upper-body yields, carried props, and rideEnd continuation cuts", (): void => {
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(movingSupportRide(
      motionActionContext(
        body,
        { carrier: "ferry", duration: 1.6 },
        { props: [FERRY], supports: deckSupports, holds: { left: "bow" } },
      ),
    ));
    assert.ok(nclose(prepared.end, 1.6, 1e-12));
    assert.equal(prepared.family, "rideMovingSupport");
    assert.equal(prepared.decisive, "riding");
    assert.ok("rideMovingSupport" in prepared.interrupts);
    assert.deepEqual(prepared.yields, [
      "leftArm",
      "rightArm",
      "leftHand",
      "rightHand",
      "head",
      "trunkTurn",
    ]);
  });

  test("refuses ground-planted feet, support-bearing hands, non-positive durations, and a negative sway", (): void => {
    const floor: IAutoMovieMotionError = readMotionFinding(movingSupportRide(
          motionActionContext(body, { carrier: "ferry", duration: 1.0 }, { props: [FERRY] }),
        ));
    assert.deepEqual([floor.kind, floor.axis], ["base", "carrier"]);
    const borne: IAutoMovieMotionError = readMotionFinding(movingSupportRide(
          motionActionContext(
            body,
            { carrier: "ferry", duration: 1.0 },
            {
              props: [FERRY],
              supports: [
                ...deckSupports,
                { part: "leftHand", kind: "grip", support: { kind: "prop", subject: "ferry" } },
              ],
            },
          ),
        ));
    assert.deepEqual([borne.kind, borne.axis], ["affordance", "hands"]);
    const duration: IAutoMovieMotionError = readMotionFinding(movingSupportRide(
          motionActionContext(
            body,
            { carrier: "ferry", duration: 0 },
            { props: [FERRY], supports: deckSupports },
          ),
        ));
    assert.deepEqual([duration.kind, duration.axis], ["parameter", "duration"]);
    const sway: IAutoMovieMotionError = readMotionFinding(movingSupportRide(
      motionActionContext(body, { carrier: "ferry", duration: 1, sway: -0.01 }, { props: [FERRY], supports: deckSupports }),
    ));
    assert.deepEqual([sway.kind, sway.axis, sway.value], ["parameter", "sway", -0.01]);
  });
});
