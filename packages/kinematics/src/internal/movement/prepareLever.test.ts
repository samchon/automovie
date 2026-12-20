import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLever } from "./prepareLever";

test("lever conversion from potential energy to kinetic energy at release", () => {
  const lever = { type: "lever", link: "beam", start: 2, mass: 3, cocked: 30, release: 30,
    long: { length: 1, load: 1 }, short: { length: 1, load: 2 } } as const;
  const move = prepareLever(lever);
  assert.ok(move && move.shape.type === "lever");
  // A balanced uniform rod contributes 1 kg m², the point masses 3.
  // Moving the extra kilogram down 1 metre releases 9.80665 J.
  const rate = move.shape.at(move.end - move.start).rate * Math.PI / 180;
  assert.ok(nclose(2 * rate ** 2, 9.80665, 1e-5));
  assert.equal(prepareLever({ ...lever, short: lever.long }), null);
});
