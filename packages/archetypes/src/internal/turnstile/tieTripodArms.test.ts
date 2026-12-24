import assert from "node:assert/strict";
import { test } from "vitest";

import { tieTripodArms } from "./tieTripodArms";

test("catches a turnstile's hub at each level arm and lets it turn one way alone", (): void => {
  const { channels, couplings } = tieTripodArms("hub", 360);
  assert.deepEqual(channels?.map(({ id }) => id), ["release"]);
  const [pawl, ...catches] = couplings!;
  assert.ok(pawl!.type === "sum");
  assert.deepEqual(pawl.oneWay, { toward: "greater", pitch: 120 });
  assert.deepEqual(
    catches.map((tie) => (tie.type === "sum" ? tie.range : undefined)),
    [0, 120, 240].map((level) => ({ least: level, most: level })),
  );
});
