import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLever } from "./prepareLever";
import { readLever } from "./readLever";

test("lever conversion from potential energy to kinetic energy at release", () => {
  const lever = { type: "lever", link: "beam", start: 2, mass: 3, cocked: 30, release: 30,
    long: { length: 1, load: 1 }, short: { length: 1, load: 2 } } as const;
  const move = prepareLever(lever);
  assert.ok(move && move.shape.type === "lever");
  // A balanced uniform rod contributes 1 kg m², the point masses 3.
  // Moving the extra kilogram down 1 metre releases 9.80665 J.
  const launched = readLever(move.shape, move.end - move.start);
  assert.ok(nclose(launched.value, 30, 1e-9));
  assert.ok(nclose(2 * (launched.rate * Math.PI / 180) ** 2, 9.80665, 1e-9));
  assert.equal(prepareLever({ ...lever, short: lever.long }), null);
});

test("a swinging beam obeys gravity's moment at every second and holds only data", () => {
  const move = prepareLever({ type: "lever", link: "beam", start: 0, mass: 100, cocked: 60, release: 75,
    long: { length: 5, load: 20 }, short: { length: 1, load: 2000 } });
  assert.ok(move && move.shape.type === "lever");
  const shape = structuredClone(move.shape);
  const gain = 9.80665 * (2000 - 100 - 200) / (2000 + 500 + 100 * 21 / 3);
  assert.deepEqual(readLever(shape, 0).rate, 0);
  assert.ok(nclose(readLever(shape, 0).value, -60, 1e-9));
  const step = 1e-4;
  for (const share of [0.2, 0.5, 0.9]) {
    const second = share * move.end;
    const state = readLever(shape, second);
    assert.ok(nclose(state.acceleration * Math.PI / 180, gain * Math.cos(state.value * Math.PI / 180), 1e-9));
    const [before, after] = [readLever(shape, second - step), readLever(shape, second + step)];
    // A central difference errs by the square of its step.
    assert.ok(nclose((after.value - before.value) / 2 / step, state.rate, 1e-3));
    assert.ok(nclose((after.rate - before.rate) / 2 / step, state.acceleration, 1e-3));
  }
  // A clock that ends before the launch refuses the throw.
  assert.equal(prepareLever({ type: "lever", link: "beam", start: 0, mass: 100, cocked: 60, release: 75,
    long: { length: 5, load: 20 }, short: { length: 1, load: 2000 } }, move.end / 2), null);
});
