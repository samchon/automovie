import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieArchetypeHandgun } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFirearm,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

/** Seconds of agreement between an authored and a planned instant. */
const SECONDS: number = 1e-6;

/** A mark at eye height 10 m down the range. */
const DOWNRANGE: IAutoMovieMotionTarget = {
  kind: "point",
  at: { x: 0, y: 1.5, z: 10 },
  frame: "world",
};

/** The seconds of the named cue, or -1 when the plan lacks it. */
function at(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  return plan.events.find((event) => event.name === name)?.time ?? -1;
}

/** A standing shooter with a compact handgun already in the right hand. */
async function shooter<P extends object>(
  params: P,
): Promise<IAutoMovieMotionHumanActionContext<P>> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const gun: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "gun",
    AutoMovieArchetypeHandgun.create({ frame: "compact" }),
    { at: { x: 0.25, y: 0.9, z: 0.2 }, yaw: 0, fixed: false },
  );
  return motionActionContext(body, params, {
    props: [gun],
    holds: { right: gun.subject },
    carried: {
      right: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  });
}

/**
 * Pin the handgun templates' clocks and the hands they leave free.
 *
 * Scenarios:
 *
 * 1. Aiming down the range reaches the line of aim at `presented`, 0.7 s in,
 *    and holds it for the default second; the head and the other arm stay
 *    free.
 * 2. High and low ready keep the same clock with an authored hold.
 * 3. A shot breaks at 0.1 s, the muzzle rises to 0.17 s and returns by
 *    0.42 s.
 * 4. A surrender reaches the head at `surrendered`, 0.8 s in, and holds
 *    two seconds with both arms claimed.
 * 5. A negative hold refuses on `hold`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each cue the firearm rows publish, the carriages, the shot's phases and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public present and fire templates for a stored body holding a produced handgun and inspects only cue times, the end and the yielded channels.
 * @evidence contracts/development/testing.md#independent-expectations The cue times are the running sums of the authored phase seconds: 0.7 s to present plus the hold, and 0.1, 0.07 and 0.25 s for the shot.
 */
describe("firearm template plan", () => {
  test("Aiming reaches the line at 0.7 s and holds a second", async () => {
    const aim: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFirearm.present(
      await shooter({ gun: "gun", target: DOWNRANGE }),
    );
    assert.ok(nclose(at(aim, "presented"), 0.7, SECONDS) && nclose(aim.end, 1.7, SECONDS), "presented at 0.7 s, held to 1.7 s");
    assert.deepStrictEqual(aim.yields, ["head", "leftArm", "leftHand"], "the head and the support arm stay free");
  });

  test("Ready carriages keep the presentation clock", async () => {
    for (const carriage of ["highReady", "lowReady"] as const) {
      const ready: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFirearm.present(
        await shooter({ gun: "gun", target: DOWNRANGE, carriage, hold: 0.5 }),
      );
      assert.ok(nclose(at(ready, "presented"), 0.7, SECONDS) && nclose(ready.end, 1.2, SECONDS), `${carriage} reached at 0.7 s and held 0.5 s`);
    }
  });

  test("A shot breaks, rises and returns", async () => {
    const shot: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFirearm.fire(
      await shooter({ gun: "gun", target: DOWNRANGE }),
    );
    assert.ok(nclose(at(shot, "break"), 0.1, SECONDS) &&
        nclose(at(shot, "risen"), 0.17, SECONDS) &&
        nclose(shot.end, 0.42, SECONDS), "break at 0.1 s, risen at 0.17 s, back by 0.42 s");
  });

  test("A surrender lays both hands on the head and holds", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const surrender: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFirearm.surrender(
      motionActionContext(body, {}),
    );
    assert.ok(nclose(at(surrender, "surrendered"), 0.8, SECONDS) && nclose(surrender.end, 2.8, SECONDS), "hands on the head at 0.8 s, held to 2.8 s");
    assert.deepStrictEqual(surrender.yields, ["head"], "both arms stay with the surrender");
  });

  test("A negative hold refuses", async () => {
    const context = await shooter({ gun: "gun", hold: -1 });
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanFirearm.present(context),
    );
    assert.deepStrictEqual([refusal?.kind, refusal?.axis], ["parameter", "hold"], "a negative hold refuses");
  });
});
