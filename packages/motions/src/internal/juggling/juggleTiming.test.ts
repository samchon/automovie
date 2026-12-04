import { AutoMovieEngineGravity } from "@automovie/engine";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { assert, test } from "../../../../../test/src/support/unit";
import type { IJuggleTimingTiming } from "./IJuggleTimingTiming";
import { juggleTiming } from "./juggleTiming";

// A throw to g/8 metres between level catches takes one second.
const HEIGHT: number = AutoMovieEngineGravity.STANDARD / 8;
const HALF_FLIGHT_HEIGHT: number = HEIGHT / 4;
const TOLERANCE: number = 1e-12;

test("gives a three-ball cascade a fifth-second dwell at one-quarter dwell ratio", (): void => {
  const timing: IJuggleTimingTiming = juggleTiming({
    pattern: "cascade",
    balls: 3,
    height: HEIGHT,
    ratio: 0.25,
    vacancy: 0.3,
  });

  assert.ok(nclose(timing.flight, 1, TOLERANCE));
  assert.ok(nclose(timing.dwell, 0.2, TOLERANCE));
  assert.ok(nclose(timing.vacancy, 0.6, TOLERANCE));
  assert.ok(nclose(timing.least, HALF_FLIGHT_HEIGHT, TOLERANCE));
});

test("accounts for the shorter low pass in a two-ball shower", (): void => {
  const timing: IJuggleTimingTiming = juggleTiming({
    pattern: "shower",
    balls: 2,
    height: HEIGHT,
    ratio: 0.25,
    vacancy: 1 / 3,
  });

  assert.ok(nclose(timing.flight, 1, TOLERANCE));
  assert.ok(nclose(timing.dwell, 2 / 9, TOLERANCE));
  assert.ok(nclose(timing.vacancy, 2 / 3, TOLERANCE));
  assert.ok(nclose(timing.least, HALF_FLIGHT_HEIGHT, TOLERANCE));
});
