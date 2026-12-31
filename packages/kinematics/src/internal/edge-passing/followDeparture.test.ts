import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { knotCurve } from "../least-work/knotCurve";
import { readKnot } from "../least-work/readKnot";
import { followDeparture } from "./followDeparture";

test("a joint that changes between the ends of a standing first curve is followed", (): void => {
  const still = standCurve("scalar", [0], { start: 0, end: 1 });
  // It leaves 0 and is back before the first quarter, where no probe of the whole span would look.
  const bump = knotCurve("scalar", [0, 0.05, 0.1, 0.15, 1].map((second) => ({
    second,
    value: [second === 0.1 ? 1 : 0],
    rate: [0],
  })));
  const result = followDeparture(
    { coordinates: [{ unit: "deg" }, { unit: "deg" }] } as unknown as Parameters<typeof followDeparture>[0],
    { follow: [0] } as unknown as Parameters<typeof followDeparture>[1],
    [still, bump],
    (_, values) => Float64Array.of(values[1]!),
    { distance: 0.001, angle: 0.1, time: 0.001 },
  );
  assert.ok(result);
  // The followed joint is held to a tenth of the angle tolerance at the knots of every curve.
  for (const [second, expected] of [[0.05, 0], [0.1, 1], [0.15, 0]] as const) {
    const actual = readKnot(result[0]!, second, "right").value[0]!;
    assert.ok(Math.abs(actual - expected) <= 0.01, `${actual} at ${second}`);
  }
});
