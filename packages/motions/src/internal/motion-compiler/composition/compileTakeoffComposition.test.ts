import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { compileTakeoffComposition } from "./compileTakeoffComposition";

test("a measured push projects absolute contact times into each independent flight prefix", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry(7);
  const contact: IAutoMovieMotionHumanPreparedContact = {
    part: "rightHand", kind: "grip", start: 0.125, end: 0.5,
    support: { kind: "person", subject: "spotter", type: "region", region: "palmLeft" },
  };
  const push: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    contacts: [contact, { ...contact, part: "leftHand", start: 0.25 }],
  });
  const compose: ReturnType<typeof compileTakeoffComposition> =
    compileTakeoffComposition(context, { success: true, value: push }, 4, 1);
  const short: ReturnType<typeof compose> = compose({
    phases: { end: 0.5, events: (): [] => [] },
    parts: [],
    get interrupts(): never { throw new Error("An impossible clock cannot read the final policy."); },
  });
  assert.ok(!short.success);
  assert.equal(short.errors[0]!.axis, "end");
  assert.equal(short.value, null);
  const full: ReturnType<typeof compose> = compose({ phases: { end: 8, events: (): [] => [] }, parts: [] });
  assert.ok(full.success);
  const errors: IAutoMovieMotionError[] = ["flight", "landing"].map((axis: string): IAutoMovieMotionError =>
    toHumanMotionError({ kind: "parameter", axis, value: 0, reason: "Stopped.", fix: "Increase the interval." }));
  const refused: ReturnType<typeof compose> = compose({
    phases: { end: 8, events: (): [] => [] },
    parts: errors.map((error: IAutoMovieMotionError): IAutoMovieMotionHumanAuthoring.IPartOutcome => ({ success: false as const, errors: [error], value: null })),
  });
  assert.ok(!refused.success && refused.value !== null);
  assert.deepEqual(refused.errors, errors);
  assert.equal(refused.value.end, 1);
  assert.equal(refused.value.contacts.length, 1);
  assert.equal(refused.value.contacts[0]!.start, 0.5);
  assert.equal(refused.value.contacts[0]!.end, 1);
  // The second support starts exactly at release, so it survives only on a longer clock.
  assert.equal(full.value.contacts.length, 2);
  assert.equal(full.value.contacts[0]!.start, 0.0625);
  assert.equal(full.value.contacts[1]!.start, 0.125);
  assert.equal(full.value.contacts[0]!.end, 0.25);
  assert.equal(push.contacts[0]!.start, 0.125);
  assert.equal(push.contacts[1]!.end, 0.5);
});
