import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { readPerformance } from "../takes/package/readPerformance";
import { checkSceneTakes } from "./checkSceneTakes";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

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
  const sub = { ...composition, performers };
  const people = performers.map(({ subject }) => subject);
  const built = PlaygroundPerformance.prepare(
    sub,
    undefined,
    undefined,
    false,
    { keypoints: people, shapes: people, mass: people },
  );
  assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
  for (const hz of [24, 96]) {
    const report = readPerformance.humanVerdicts(compiler, built.value.performance, hz);
    assert.ok(report.success, report.success ? undefined : JSON.stringify(report.errors));
    assert.deepEqual(report.value.findings, []);
  }
});
