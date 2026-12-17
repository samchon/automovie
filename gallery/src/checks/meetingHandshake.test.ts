import { AutoMovieMotionHumanVerdicts } from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkSceneTakes } from "./checkSceneTakes";

/** The open palms fit, but a finger used to close through the other forearm. */
test("the meeting handshake clears both forearms through contact and release", () => {
  const job = checkSceneTakes.list(["meeting"])[0]!;
  const composition = checkSceneTakes.compose(job);
  // Keep both entries and the independent approach and release clocks.
  const performers = composition.performers
    .filter(({ subject }) => subject === "ana" || subject === "ben")
    .map((performer) => {
      const end = performer.actions.findIndex(({ name }) => name === "handshake");
      assert.ok(end >= 0);
      return { ...performer, actions: performer.actions.slice(0, end + 1) };
    });
  assert.equal(performers.length, 2);
  const played = checkSceneTakes.play(job, { ...composition, performers });
  assert.ok(played.success, played.success ? undefined : JSON.stringify(played.errors));
  const performance = played.value.performance;
  assert.ok(performance);
  for (const hz of [24, 96])
    assert.deepEqual(AutoMovieMotionHumanVerdicts.read(performance, hz).findings, []);
});
