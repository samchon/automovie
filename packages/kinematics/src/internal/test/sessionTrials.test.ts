import assert from "node:assert/strict";
import { test } from "vitest";

import { sessionTrials } from "./sessionTrials";

test("the slide trial distinguishes a world root from the same curves in the pad frame", () => {
  assert.throws(() => sessionTrials("slides-play").run(),
    /The root of slides is stated in the frame of the world at 0 s, where the relation stands places it/);
  const held = sessionTrials("slides-held").run();
  assert.ok("samples" in held.answer);
  const { seeks, samples, written } = held.answer;
  assert.ok(written.success);
  assert.deepEqual(held.calls, { playback: 61 * 2 * 3 });
  const bearing = sessionTrials("slides");
  assert.ok("seconds" in bearing.stage);
  assert.deepEqual(bearing.stage.seconds, seeks);
  assert.deepEqual(bearing.run().calls, { bearing: 61 * 2 * 3 });
  // Both limits of each half-cubic have the same height, and the return mirrors the descent.
  for (const [index, { second, side }] of seeks.entries()) {
    assert.equal(side, index % 2 ? "right" : "left");
    const t = Math.min(second, 2 - second);
    const height = -0.125 * t * t * (3 - 2 * t);
    const body = samples[index]!.bodies[1];
    assert.ok(body?.type === "present");
    assert.equal(body.values.length, 2);
    for (const value of body.values) assert.ok(Math.abs(value - height) <= 1e-12);
    if (index < 122) assert.ok(Math.abs(second - Math.floor(index / 2) / 30) < 1e-12);
    else {
      const first = seeks.findIndex(one => one.second === second && one.side === side);
      assert.ok(first >= 0 && first < 122);
      assert.deepEqual(samples[index], samples[first]);
    }
  }
  for (const times of written.value.curves.map(curve => curve.times))
    for (const second of times)
      for (const side of ["left", "right"])
        assert.equal(seeks.filter(one => one.side === side && one.second === second).length, 3);
});

test("the squat trial traces every check and solve in order without changing its answer", () => {
  const events: { kind: string; unit: string; rounds?: number }[] = [];
  const trial = sessionTrials("squat", (kind, value) => {
    assert.ok(value && typeof value === "object" && "unit" in value && typeof value.unit === "string");
    if (kind === "rounds") assert.ok("rounds" in value && Array.isArray(value.rounds));
    events.push({ kind, unit: value.unit,
      ...("rounds" in value && typeof value.rounds === "number" && { rounds: value.rounds }) });
  });
  const counted = trial.run();
  assert.ok("solvePose" in counted.calls);
  assert.deepEqual(counted, sessionTrials("squat").run());
  const { checkBase, solvePose, rounds } = counted.calls;
  assert.ok(checkBase !== undefined && checkBase > 0 && solvePose !== undefined && solvePose > 0);
  assert.equal(counted.calls.attempts, solvePose);
  const calls = events.filter(({ kind }) => kind.endsWith("-in") || kind.endsWith("-out"));
  assert.equal(calls.length, 2 * (checkBase + solvePose));
  const solve = ["solve-in", "solve-context", "solve-out", "solved-context", "rate-links"];
  const check = ["check-in", "check-out", "checked-context"];
  assert.equal(events.length, solve.length * solvePose + check.length * checkBase + 1);
  let index = 0;
  while (index < events.length - 1) {
    const { kind, unit } = events[index]!;
    const group = kind === "solve-in" ? solve : check;
    assert.deepEqual(
      events.slice(index, index + group.length).map((event) => [event.kind, event.unit]),
      group.map((name) => [name, unit]),
    );
    index += group.length;
  }
  assert.deepEqual(events.slice(index), [{ kind: "rounds", unit: "bear" }]);
  for (const [kind, count] of [["check", checkBase], ["solve", solvePose]] as const) {
    const inputs = events.filter((one) => one.kind === kind + "-in");
    const outputs = events.filter((one) => one.kind === kind + "-out");
    assert.equal(inputs.length, count);
    assert.deepEqual(outputs.map(({ unit }) => unit), inputs.map(({ unit }) => unit));
    if (kind === "solve") assert.equal(outputs.reduce((sum, one) => sum + (one.rounds ?? 0), 0), rounds);
  }
});
