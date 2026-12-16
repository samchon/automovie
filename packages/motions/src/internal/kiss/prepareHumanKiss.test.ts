import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { HUMAN_KISS_HOLD } from "./HUMAN_KISS_HOLD";
import { HUMAN_KISS_INTERRUPTS } from "./HUMAN_KISS_INTERRUPTS";
import { prepareHumanKiss } from "./prepareHumanKiss";

test("publishes the kiss's approach, held contact and parting, keeping the shared cut table", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const partner: IAutoMovieMotionHumanPosture = motionActionContext(body, {}, {
    at: { x: 0, y: 0, z: 0.6 },
    yaw: 180,
  }).entry.posture;
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams> =
    motionActionContext<IAutoMovieMotionHumanKiss.IParams>(
      body,
      { partner: "b", region: "forehead" },
      { partners: [{ subject: "b", body, plan: { end: 4, events: [], contacts: [], posture: () => partner } }] },
    );
  const kiss: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanKiss(context));

  // The lips arrive at `contact` (also `ready`) and leave at `part` (also
  // `relax`), held the kiss's hold between, approach and parting over the
  // same transport.
  const contact: number = at(kiss.events, "contact");
  const part: number = at(kiss.events, "part");
  assert.equal(at(kiss.events, "ready"), contact);
  assert.equal(at(kiss.events, "relax"), part);
  assert.ok(contact > 0, `contact ${contact}`);
  assert.ok(Math.abs(part - contact - HUMAN_KISS_HOLD) < 1e-9, `held ${part - contact}`);
  assert.ok(Math.abs(kiss.end - part - contact) < 1e-9, `approach ${contact}, parting ${kiss.end - part}`);

  assert.equal(kiss.family, "kiss");
  assert.equal(kiss.decisive, "contact");
  assert.equal(kiss.interrupts, HUMAN_KISS_INTERRUPTS);
  assert.notEqual(kiss.overlay, true);
});

/** The time of the named event, which must be published once. */
function at(events: readonly IAutoMovieMotionEvent[], name: string): number {
  const found: IAutoMovieMotionEvent[] = events.filter(
    (event: IAutoMovieMotionEvent): boolean => event.name === name,
  );
  assert.equal(found.length, 1, `event ${name}`);
  return found[0]!.time;
}
