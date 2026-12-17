import { AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkSceneTakes } from "./checkSceneTakes";

/** Exercise the actual placed phone action, including settlement and playback. */
test("the meeting phone gesture clears the head without reversing the hand", () => {
  const job = checkSceneTakes.list(["meeting"])[0]!;
  const composition = checkSceneTakes.compose(job);
  const cal = composition.performers.find(({ subject }) => subject === "cal");
  assert.ok(cal);
  const phone = cal.actions[0]!;
  assert.equal(phone.name, "checkPhone");
  // This first action has no partner. Retain its seed, entry, body and cues.
  const played = checkSceneTakes.play(job, {
    ...composition,
    performers: [{ ...cal, actions: [phone] }],
  });
  assert.ok(played.success, played.success ? undefined : JSON.stringify(played.errors));
  const performance = played.value.performance;
  assert.ok(performance);
  // The film rate sees the reach reversal. The finer readings also see the
  // head crossing between the last approach key and the first contact.
  const findings = [12, 24, 48, 96].flatMap((hz) =>
    AutoMovieMotionHumanVerdicts.read(performance, hz).findings,
  );
  assert.deepEqual(findings, []);
});
