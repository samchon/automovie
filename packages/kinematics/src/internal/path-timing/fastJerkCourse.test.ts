import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { watchHost } from "../test/watchHost";
import { fastJerkCourse } from "./fastJerkCourse";

describe("fastJerkCourse closed-form and Newton speed solver", (): void => {
  test("solves symmetric ends in closed form and asymmetric ends by tolerance-bounded Newton", (): void => {
    const symLimits = {
      speed: 10,
      speedTrack: 0,
      gain: 2,
      gainTrack: 0,
      braking: 2,
      brakingTrack: 0,
      jerk: 8,
      jerkTrack: 0,
    };
    const sym = watchHost(Math, "abs", () =>
      fastJerkCourse(symLimits, { from: 0, to: 1, start: 0, end: 0 }, 1e-4),
    );
    assert.ok(sym.value !== null);
    assert.ok(sym.value.way <= 1 + 1e-6);
    assert.ok(sym.value.seconds > 0);
    // Equal ends + equal gain/braking is closed form (<= 8 abs calls vs > 60 for 30 bisections).
    assert.ok(sym.calls.length <= 8, `expected <= 8 abs calls for symmetric course, got ${sym.calls.length}`);

    const asymLimits = { ...symLimits, gain: 3, braking: 1.5 };
    const asym = watchHost(Math, "abs", () =>
      fastJerkCourse(asymLimits, { from: 0, to: 1, start: 0.2, end: 0.5 }, 1e-4),
    );
    assert.ok(asym.value !== null);
    assert.ok(asym.value.way <= 1 + 1e-4);
    // Safeguarded Newton at 1e-4 s tolerance takes <= 24 abs calls (vs > 60 for 30 bisections).
    assert.ok(asym.calls.length <= 24, `expected <= 24 abs calls for asymmetric course, got ${asym.calls.length}`);
  });
});
