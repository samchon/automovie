import assert from "node:assert/strict";
import { test } from "vitest";

import { sessionTrials } from "./sessionTrials";

test("the slide trial distinguishes a world root from the same curves in the pad frame", () => {
  assert.throws(() => sessionTrials("slides-play").run(),
    /The root of slides is stated in the frame of the world at 0 s, where the relation stands places it/);
  const held = sessionTrials("slides-held").run();
  assert.ok("samples" in held.answer);
  const { samples, written } = held.answer;
  assert.ok(written.success);
  assert.deepEqual(held.calls, { playback: 61 });
  for (const [index, height] of [[0, 0], [30, -0.125], [60, 0]] as const) {
    const body = samples[index]!.bodies[1];
    assert.ok(body?.type === "present");
    assert.equal(body.values.length, 2);
    for (const value of body.values) assert.ok(Math.abs(value - height) <= 1e-12);
  }
});

test("the squat trial traces every check and solve in order without changing its answer", () => {
  const events: { kind: string; unit: string; rounds?: number }[] = [];
  const trial = sessionTrials("squat", (kind, value) => {
    assert.ok(value && typeof value === "object" && "unit" in value && typeof value.unit === "string");
    events.push({ kind, unit: value.unit,
      ...("rounds" in value && typeof value.rounds === "number" && { rounds: value.rounds }) });
  });
  const counted = trial.run();
  assert.ok("solvePose" in counted.calls);
  assert.deepEqual(counted, sessionTrials("squat").run());
  const { checkBase, solvePose, rounds } = counted.calls;
  assert.ok(checkBase !== undefined && checkBase > 0 && solvePose !== undefined && solvePose > 0);
  assert.equal(events.length, 2 * (checkBase + solvePose));
  for (const [kind, count] of [["check", checkBase], ["solve", solvePose]] as const) {
    const inputs = events.filter((one) => one.kind === kind + "-in");
    const outputs = events.filter((one) => one.kind === kind + "-out");
    assert.equal(inputs.length, count);
    assert.deepEqual(outputs.map(({ unit }) => unit), inputs.map(({ unit }) => unit));
    if (kind === "solve") assert.equal(outputs.reduce((sum, one) => sum + (one.rounds ?? 0), 0), rounds);
  }
});
