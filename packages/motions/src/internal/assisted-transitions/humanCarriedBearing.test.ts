import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionCoupleContext } from "../test/motions/authoring/motionCoupleContext";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { HUMAN_CARRIED_TAKE } from "./HUMAN_CARRIED_TAKE";
import { humanCarriedBearing } from "./humanCarriedBearing";

test("holds the borne person with both hands over the held span of its own overlaid act", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const solves: IAutoMovieMotionCoupling[] = [];
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBearing> =
    motionCoupleContext<IAutoMovieMotionHumanCarried.IBearing>(
      "a",
      { a: { body, at: { x: 0, y: 0, z: 0 } }, b: { body, at: { x: 0, y: 0, z: -0.3 } } },
      { bearer: "a", borne: "b" },
      solves,
      { of: "b" },
    );
  const carried: IAutoMovieMotionHumanPrepared = requireMotionValue(humanCarriedBearing(context));
  // The couple solves its coupling once for the occurrence.
  assert.equal(solves.length, 1);

  // The carry lasts its default two seconds: the lift over the take, the
  // hold to the end, no set-down.
  const hold: number = 2;
  assert.equal(carried.end, hold);
  assert.equal(at(carried.events, "lift"), 0);
  assert.equal(at(carried.events, "held"), HUMAN_CARRIED_TAKE);
  assert.equal(at(carried.events, "setDown"), hold);

  // The piggyback's hands hold the borne person from the hold to the end,
  // bearing nothing themselves.
  for (const part of ["leftHand", "rightHand"] as const) {
    const grips: IAutoMovieMotionHumanPreparedContact[] = carried.contacts.filter(
      (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
        contact.part === part && contact.kind === "grip",
    );
    assert.ok(grips.length > 0, `${part} grips nothing`);
    for (const grip of grips) {
      assert.equal(grip.support.kind, "person");
      assert.equal(grip.support.kind === "person" ? grip.support.subject : null, "b");
      assert.equal(grip.start, HUMAN_CARRIED_TAKE / hold);
      assert.equal(grip.end, 1);
      assert.equal(grip.load, 0);
    }
  }

  // Performed over the bearer's own act, entered by inertialization anywhere.
  assert.equal(carried.overlay, true);
  assert.deepEqual(carried.interrupts, {
    any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  });
  assert.equal(carried.yields, undefined);
  assert.equal(carried.family, undefined);
});

/** The time of the named event, which must be published once. */
function at(events: readonly IAutoMovieMotionEvent[], name: string): number {
  const found: IAutoMovieMotionEvent[] = events.filter(
    (event: IAutoMovieMotionEvent): boolean => event.name === name,
  );
  assert.equal(found.length, 1, `event ${name}`);
  return found[0]!.time;
}
