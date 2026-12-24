import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import type { IBorneThing } from "./IBorneThing";
import { supportLoads } from "./supportLoads";

const on = (id: string, most: number | null, host: string | null = null, pressure: number | null = null): IBorneThing.IBearer =>
  ({ id, host, at: [id], most, pressure });
const thing = (mass: number, ...bearers: IBorneThing.IBearer[]): IBorneThing => ({ mass, area: 0.5, bearers });
const measured = (things: Record<string, IBorneThing>): (number | undefined)[] =>
  supportLoads(new Map(Object.entries(things))).map((fault) => fault.measured);

test("a support tells the weight of all that lies on it, over what lies between", (): void => {
  const things = (most: number): Record<string, IBorneThing> => ({
    crate: thing(3, on("branch", most)),
    basket: thing(1, on("branch", most)),
    stone: thing(6, on("lid", null, "crate")),
  });
  const weight: number = 10 * STANDARD_GRAVITY;
  assert.deepEqual(measured(things(weight * 1.01)), []);
  const [told] = measured(things(weight * 0.99));
  assert.ok(nclose(told!, weight, 1e-9));
});

test("two supports of one thing bear half of it each", (): void => {
  const weight: number = 4 * STANDARD_GRAVITY;
  assert.deepEqual(measured({ plank: thing(8, on("left", weight * 1.01), on("right", weight * 1.01)) }), []);
  assert.equal(measured({ plank: thing(8, on("left", weight * 0.99), on("right", null)) }).length, 1);
});

test("a weight on a small foot is too much for a square metre", (): void => {
  const pressure: number = 2 * STANDARD_GRAVITY;
  assert.deepEqual(measured({ box: thing(0.9, on("ice", null, null, pressure)) }), []);
  assert.ok(nclose(measured({ box: thing(1.5, on("ice", null, null, pressure)) })[0]!, 3 * STANDARD_GRAVITY, 1e-9));
});

test("things that bear each other end the sum", (): void => {
  assert.equal(measured({ a: thing(1, on("b/top", 1, "b")), b: thing(1, on("a/top", 1, "a")) }).length, 2);
});
