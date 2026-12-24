import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { readPerformance } from "../takes/package/readPerformance";
import { checkSceneTakes } from "./checkSceneTakes";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/** Exercise the actual placed phone action, including settlement and playback. */
test("the meeting phone gesture clears the head without reversing the hand", () => {
  const job = checkSceneTakes.list(["meeting"])[0]!;
  const composition = checkSceneTakes.compose(job);
  const cal = composition.performers.find(({ subject }) => subject === "cal");
  assert.ok(cal);
  const phone = cal.actions[0]!;
  assert.equal(phone.name, "checkPhone");
  // This first action has no partner. Retain its seed, entry, body and cues.
  const sub = {
    ...composition,
    performers: [{ ...cal, actions: [phone] }],
  };
  const built = PlaygroundPerformance.prepare(
    sub,
    undefined,
    undefined,
    false,
    { keypoints: ["cal"], shapes: ["cal"], mass: ["cal"] },
  );
  assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
  // The film rate sees the reach reversal. The finer readings also see the
  // head crossing between the last approach key and the first contact.
  const findings = [12, 24, 48, 96].flatMap((hz) => {
    const report = readPerformance.humanVerdicts(compiler, built.value.performance, hz);
    assert.ok(report.success, report.success ? undefined : JSON.stringify(report.errors));
    return report.value.findings;
  });
  assert.deepEqual(findings, []);
});
