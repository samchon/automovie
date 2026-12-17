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
import { humanCarriedBorne } from "./humanCarriedBorne";

test("rests on the bearer over the held span, yielding a fresh head channel list per occurrence", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const solves: IAutoMovieMotionCoupling[] = [];
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBorne> =
    motionCoupleContext<IAutoMovieMotionHumanCarried.IBorne>(
      "b",
      { a: { body, at: { x: 0, y: 0, z: 0 } }, b: { body, at: { x: 0, y: 0, z: -0.3 } } },
      { bearer: "a", borne: "b" },
      solves,
      { partner: "a" },
    );
  const carried: IAutoMovieMotionHumanPrepared = requireMotionValue(humanCarriedBorne(context));
  // The couple solves its coupling once for the occurrence.
  assert.equal(solves.length, 1);

  // The carry lasts its default two seconds: the lift over the take, the
  // hold to the end, no set-down.
  const hold: number = 2;
  assert.equal(carried.end, hold);
  assert.equal(at(carried.events, "lift"), 0);
  assert.equal(at(carried.events, "held"), HUMAN_CARRIED_TAKE);
  assert.equal(at(carried.events, "setDown"), hold);

  // The piggyback rests the sternum on the bearer's upper back over the hold.
  const rests: IAutoMovieMotionHumanPreparedContact[] = carried.contacts.filter(
    (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
      contact.kind === "bear" &&
      contact.region === "sternum" &&
      contact.support.kind === "person" &&
      contact.support.region === "upperBack",
  );
  assert.equal(rests.length, 1);
  // Every contact on a person is on the bearer, from the hold to the end.
  const onPerson: IAutoMovieMotionHumanPreparedContact[] = carried.contacts.filter(
    (contact: IAutoMovieMotionHumanPreparedContact): boolean => contact.support.kind === "person",
  );
  for (const contact of onPerson) {
    assert.equal(contact.support.kind === "person" ? contact.support.subject : null, "a");
    assert.equal(contact.start, HUMAN_CARRIED_TAKE / hold);
    assert.equal(contact.end, 1);
  }

  assert.deepEqual(carried.interrupts, {
    any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  });
  assert.deepEqual(carried.yields, ["head"]);
  assert.notEqual(carried.overlay, true);
  assert.equal(carried.family, undefined);
  assert.notEqual(requireMotionValue(humanCarriedBorne(context)).yields, carried.yields);
});

/** The time of the named event, which must be published once. */
function at(events: readonly IAutoMovieMotionEvent[], name: string): number {
  const found: IAutoMovieMotionEvent[] = events.filter(
    (event: IAutoMovieMotionEvent): boolean => event.name === name,
  );
  assert.equal(found.length, 1, `event ${name}`);
  return found[0]!.time;
}
