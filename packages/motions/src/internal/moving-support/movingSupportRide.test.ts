import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { movingSupportRide } from "./movingSupportRide";

const FERRY: IAutoMovieMotionHumanProp = {
  subject: "ferry",
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  points: {},
  affordances: [],
};

describe("movingSupportRide", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const deckSupports = [
    { part: "leftFoot" as const, kind: "plant" as const, support: { kind: "prop" as const, subject: "ferry", point: "deck" } },
    { part: "rightFoot" as const, kind: "plant" as const, support: { kind: "prop" as const, subject: "ferry", point: "deck" } },
  ];

  test("rides a named carrier for the fixed duration and publishes rideEnd continuation cuts", () => {
    const prepared = movingSupportRide(
      motionActionContext(
        body,
        { carrier: "ferry", duration: 1.6 },
        { props: [FERRY], supports: deckSupports },
      ),
    );
    assert.ok(nclose(prepared.end, 1.6, 1e-12));
    assert.equal(prepared.family, "rideMovingSupport");
    assert.equal(prepared.decisive, "riding");
    assert.ok("rideMovingSupport" in prepared.interrupts);
  });

  test("refuses ground-planted feet, occupied hands, or non-positive ride durations", () => {
    assert.throws(
      () =>
        movingSupportRide(
          motionActionContext(body, { carrier: "ferry", duration: 1.0 }, { props: [FERRY] }),
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "carrier",
    );
    assert.throws(
      () =>
        movingSupportRide(
          motionActionContext(
            body,
            { carrier: "ferry", duration: 1.0 },
            { props: [FERRY], supports: deckSupports, holds: { left: "bag" } },
          ),
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "hands",
    );
    assert.throws(
      () =>
        movingSupportRide(
          motionActionContext(
            body,
            { carrier: "ferry", duration: 0 },
            { props: [FERRY], supports: deckSupports },
          ),
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "duration",
    );
  });
});
