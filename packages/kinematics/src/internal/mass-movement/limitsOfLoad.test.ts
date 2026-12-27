import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { limitsOfLoad } from "./limitsOfLoad";

const at = (x: number, y: number, z: number): Vector => ({ x, y, z });
const NAMED = { body: "one", part: "trunk" } as const;

/** Two points 0.6 m apart along X that press along a normal, each with a friction of 0.5. */
const pair = (normal: Vector, pull: number | null = null): readonly AutoMovieKinematicsMassSupport.IContact[] => [-0.3, 0.3].map((x, relation) => ({
  relation, corners: [at(x, 0, 0)], normal, friction: 0.5, most: null, pull, force: null, share: null, habit: null,
}));
const tell = (force: Vector, moment: Vector, contacts = pair(at(0, 1, 0))) =>
  limitsOfLoad({ force, moment }, at(0, 1, 0), contacts, NAMED).map(({ field, limit, asked }) => [field, limit.value, limit.unit, Number(asked!.value.toFixed(9))]);

test.each([
  { name: "is drawn down by 30 N", force: at(5, -30, 0), moment: at(0, 0, 0), told: ["pull", 0, "N", 30] },
  { name: "is pushed aside by 0.8 of what presses", force: at(80, 100, 0), moment: at(0, 0, 0), told: ["friction", 0.5, "1", 0.8] },
  // Two points on one line hold a turn by the friction of each times its 0.3 m, and the bound is 0.6 / sqrt(3) m for all shapes.
  { name: "is turned by 40 N m", force: at(0, 100, 0), moment: at(0, 40, 0), told: ["friction", 0.5, "1", Number(((40 * Math.sqrt(3)) / (100 * 0.6)).toFixed(9))] },
])("a load that $name names the limit that is passed", ({ force, moment, told }): void => {
  assert.deepEqual(tell(force, moment), [told]);
});

test("a contact that holds on tells its pull, and a load that the contacts can give names nothing", (): void => {
  assert.deepEqual(tell(at(0, -30, 0), at(0, 0, 0), pair(at(0, 1, 0), 10)), [["pull", 20, "N", 30]]);
  assert.deepEqual(tell(at(0, 100, 0), at(0, 0, 0)), []);
});

test("a force beside the place of the mass turns about the place where it presses, not about the mass", (): void => {
  // The force of (40, 100, 0) N through a place 1 m above the ground presses 0.4 m aside, and has no turn about the upright there.
  assert.deepEqual(tell(at(40, 100, 0), at(0, 0, 0)), []);
  // A sideways force that passes 1 m beside it does.
  assert.equal(tell(at(0, 100, 40), at(0, 40, 0)).length, 1);
});

test("contacts that press along two directions give no single number", (): void => {
  assert.deepEqual(tell(at(0, -30, 0), at(0, 0, 0), [...pair(at(0, 1, 0)), ...pair(at(1, 0, 0))]), []);
});

test("a transverse demand without pressure has no finite coefficient", (): void => {
  const zero = at(0, 0, 0);
  const up = at(0, 1, 0);
  const fixed = pair(up);
  assert.deepEqual(limitsOfLoad({ force: at(1, 0, 0), moment: zero }, up, fixed, NAMED), [
    { type: "limit", ...NAMED, field: "friction", limit: { value: 0.5, unit: "1" } },
  ]);
  assert.deepEqual(tell(zero, zero), []);
  assert.deepEqual(tell(at(5, -10, 0), zero, pair(up, 10)), []);
  assert.deepEqual(tell(at(6, -10, 0), zero, pair(up, 10)), [["friction", 0.5, "1", 0.6]]);
  assert.deepEqual(tell(at(0, 60, 0), zero, fixed.map((one) => ({ ...one, most: 20 }))), [["load", 40, "N", 60]]);
  assert.deepEqual(tell(at(0, 100, 0), up, [fixed[0]!]), [["moment", 0, "N*m", 1]]);
});

test("the diameter bound holds for a large regular polygon", (): void => {
  for (const count of [512, 1024]) {
    const corners = Array.from({ length: count }, (_, i) => {
      const angle = (2 * Math.PI * i) / count;
      return at(0.3 * Math.cos(angle), 0, 0.3 * Math.sin(angle));
    });
    assert.deepEqual(tell(at(0, 100, 0), at(0, 40, 0), [{ ...pair(at(0, 1, 0))[0]!, corners }]), [
      ["friction", 0.5, "1", Number(((40 * Math.sqrt(3)) / 60).toFixed(9))],
    ]);
  }
});
