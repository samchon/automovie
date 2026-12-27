import assert from "node:assert/strict";
import { test } from "vitest";

import { stateBodies } from "../test/stateBodies";
import { bindPhases } from "./bindPhases";
import { cutPhases } from "./cutPhases";

test("equal settings reuse even a failed phase cut and a new second runs every check", (): void => {
  const { staging, seconds } = stateBodies({ bodies: [], statements: [], instants: { start: 0, middle: 0.5, last: 1 } });
  let cuts = 0;
  const cut = bindPhases((props) => {
    ++cuts;
    return cutPhases(props);
  });
  const first = cut({ staging, seconds, missed: [] });
  assert.ok(first.success);
  const copy = { ...staging, statements: staging.statements.map((one) => ({ ...one, cuts: one.cuts.slice(), moments: one.moments.slice() })) };
  assert.equal(cut({ staging: copy, seconds: seconds.slice(), missed: [] }), first);
  assert.equal(cuts, 1);
  const signed = seconds.slice();
  signed[0] = -0;
  cut({ staging, seconds: signed, missed: [] });
  assert.equal(cuts, 2);
  const outside = seconds.map((one) => one === 0.5 ? -1 : one);
  const bad = cut({ staging, seconds: outside, missed: [] });
  assert.equal(bad.success, false);
  assert.equal(cut({ staging: copy, seconds: outside.slice(), missed: [] }), bad);
  assert.equal(cuts, 3);
  assert.deepEqual(cut({ staging, seconds, missed: [] }), first);
  assert.equal(cuts, 4);
});

test("an unused next pass, its address and a changed time in the same buffer decide the cut", (): void => {
  const { staging, seconds } = stateBodies({ bodies: [], statements: [] });
  const times = Float64Array.of(...seconds, 2);
  const moment = staging.moments.at(-1)!;
  const props = (name: string, side: "begin" | "at") => ({
    staging: { ...staging, moments: [
      ...staging.moments, { ...moment, side, statement: { path: [name], passes: [] } },
    ] },
    seconds: times, missed: [],
  });
  const cut = bindPhases(cutPhases);
  const next = props("next", "begin");
  const extra = props("next", "at");
  const renamed = props("another", "at");
  assert.ok(cut(next).success);
  for (const one of [extra, renamed]) {
    const result = cut(one);
    assert.deepEqual(result, cutPhases(one));
    assert.equal(result.success, false);
    assert.ok(result.errors[0]!.reason.includes(one.staging.moments.at(-1)!.statement!.path[0]!));
    assert.equal(cut(one), result);
  }
  times[times.length - 1] = 0.5;
  const moved = cut(renamed);
  assert.ok(moved.success);
  assert.deepEqual(moved, cutPhases(renamed));
  times[times.length - 1] = 2;
  assert.deepEqual(cut(renamed), cutPhases(renamed));
});
