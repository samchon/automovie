import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import type { IMotionIntervalPrepared } from "./IMotionIntervalPrepared";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { prepareMotionClock } from "./prepareMotionClock";

test("binds interval progress to the named instants? seconds", () => {
  const ROUNDING: number = 1e-12;

  const named: IMotionIntervalPrepared = prepareMotionClock(
    motionClock(3, [
      { name: "reach", time: 0.5 },
      { name: "hold", time: 2.5 },
    ]),
    "reach",
    "hold",
  );
  assert.ok(
    nclose(named.linear(1), 0.25, ROUNDING) &&
    nclose(named.progress(1), 0.103515625, ROUNDING),
    "a named window reads its seconds",
  );
});
