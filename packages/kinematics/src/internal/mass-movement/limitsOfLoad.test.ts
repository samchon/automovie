import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { acceptStaged } from "../test/acceptStaged";
import { near } from "../test/trial/near";
import { limitsOfLoad } from "./limitsOfLoad";
import { measureFlatSupport } from "./measureFlatSupport";
import { prepareBearingReader } from "./prepareBearingReader";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const NAMED = { body: "one", part: "trunk" } as const;

/** Two points 0.6 m apart along X that press along a normal, each with a friction of 0.5. */
const pair = (normal: IAutoMovieVector3, pull: number | null = null): readonly AutoMovieKinematicsMassSupport.IContact[] => [-0.3, 0.3].map((x, relation) => ({
  relation, corners: [at(x, 0, 0)], normal, friction: 0.5, most: null, pull, force: null, share: null, habit: null,
}));
const tell = (force: IAutoMovieVector3, moment: IAutoMovieVector3, contacts = pair(at(0, 1, 0))) =>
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

test("a second supporting contact restores the required tangential force", (): void => {
  const up = at(0, 1, 0);
  const zero = at(0, 0, 0);
  const [first, other] = pair(up);
  const force = at(60, 100, 0);
  assert.deepEqual(tell(force, zero, [first!]), [["friction", 0.5, "1", 0.6]]);
  // Each carries 50 N vertically. The two tangential reactions can be
  // 25 N and 35 N. Apply their resultant at the contact plane.
  const contacts = [first!, { ...other!, friction: 0.7 }];
  assert.deepEqual(limitsOfLoad({ force, moment: zero }, zero, contacts, NAMED), []);
  const support = (on: typeof contacts) => acceptStaged(AutoMovieKinematicsMassSupport.measure({
    mass: 1, gravity: at(0, -100, 0), centre: zero, acceleration: at(60, 0, 0), turning: zero,
    force: zero, moment: zero, contacts: on, tolerance: 0.001, loads: true,
  }));
  assert.equal(support([first!]).reserve, -Infinity);
  const result = support(contacts);
  assert.ok(result.reserve >= 0);
  assert.ok(result.loads);
  for (const [i, load] of result.loads.entries()) {
    near(load.force.y, 50, 1e-9, "normal equilibrium");
    near(load.force.x, i === 0 ? 25 : 35, 1e-9, "friction at the shared limit");
  }
  assert.equal(result.loads.length, 2);
  assert.deepEqual(limitsOfLoad({ force, moment: zero }, zero, [
    first!, { ...other!, friction: null },
  ], NAMED), []);

  // A force along the second normal needs no friction at all. A pair of
  // opposite tilts can also share a vertical load with zero shear.
  const tilt: number = 1 / 1024;
  const height: number = Math.sqrt(1 - tilt * tilt);
  const tilted = { ...other!, normal: at(tilt, height, 0), friction: 0 };
  const level = { ...first!, friction: 0 };
  assert.equal(tell(tilted.normal, zero, [level]).length, 1);
  assert.deepEqual(limitsOfLoad(
    { force: tilted.normal, moment: zero }, tilted.corners[0]!, [level, tilted], NAMED,
  ), []);
  assert.deepEqual(tell(up, zero, [{ ...level, normal: at(-tilt, height, 0) }, tilted]), []);
});

test("a second supporting contact clips the pressure segment for either direction and order", () => {
  const zero = at(0, 0, 0);
  const supports = pair(at(0, 1, 0)).map((one, index) => ({
    ...one, friction: index === 0 ? 0.5 : 0.75, corners: [at(index - 0.5, 0, 0)],
  }));
  for (const contacts of [supports, [...supports].reverse()])
    for (const sign of [1, -1])
      for (const [shear, reserve] of [[5, 0], [5.5, -0.25], [6, -0.5]] as const) {
        const result = acceptStaged(AutoMovieKinematicsMassSupport.measure({
          mass: 1, gravity: at(0, -8, 0), centre: zero, acceleration: at(sign * shear, 0, 0),
          turning: zero, force: zero, moment: zero, contacts, tolerance: 0.001, loads: true,
        }));
        assert.equal(result.reserve, reserve);
        if (reserve < 0) assert.equal(result.loads, null);
        else {
          assert.equal(result.loads?.length, 2);
          for (const [index, one] of result.loads!.entries()) {
            near(one.force.y, 4, 1e-9, "equal pressure");
            near(one.force.x, sign * 4 * contacts[index]!.friction, 1e-9, "fully used friction");
          }
        }
      }
  const question = {
    contacts: supports.map((one, index) => ({ ...one, corners: [at(index, 0, 0)] })),
    force: at(5, 8, 0), height: 0, twist: 0, near: 64 * Number.EPSILON,
  };
  assert.ok(measureFlatSupport(question));
  // Both shears round to 6 N. Only the axial one is within the
  // strongest contact's capacity, even with exact collinearity.
  for (const z of [0, AutoMovieGeometryMath.pow(2, -100)]) {
    const aligned = {
      ...question, force: at(6, 8, z), near: 1e-13,
      contacts: question.contacts.map((one, i) => ({ ...one, corners: [at(i * 6, 0, i * z)] })),
    };
    assert.equal(measureFlatSupport(aligned) !== undefined, z === 0);
  }
  assert.equal(measureFlatSupport({ ...question, force: at(5, 8, Number.MIN_VALUE) }), undefined);
  assert.equal(measureFlatSupport({ ...question, twist: Number.EPSILON }), undefined);
  assert.equal(measureFlatSupport({ ...question, contacts: question.contacts.map((one) => ({ ...one, most: 4 })) }), undefined);
});

test("unilateral support and shear bounds include equality at each pressure scale", () => {
  const zero = at(0, 0, 0);
  for (const scale of [1 / 1024, 1, 1024]) {
    const contact = {
      ...pair(at(0, 1, 0))[0]!, corners: [zero], most: 8 * scale, pull: 2 * scale,
    };
    const bound = (shear: number, push: number) => limitsOfLoad(
      { force: at(shear * scale, push * scale, 0), moment: zero }, zero, [contact], NAMED,
    ).map(({ field }) => field);
    assert.deepEqual(bound(0, -2), []);
    assert.deepEqual(bound(0, -3), ["pull"]);
    assert.deepEqual(bound(5, 8), []);
    assert.deepEqual(bound(5, 9), ["load"]);
    assert.deepEqual(bound(6, 8), ["friction"]);
  }
  // Each small contact can carry one more newton. Adding those newtons
  // one at a time to the first capacity can round both contributions away.
  const large: number = 9007199254740992;
  const supports = [large, 1, 1].map((capacity, relation) => ({
    ...pair(at(0, 1, 0))[0]!, relation, corners: [zero], most: capacity, pull: capacity,
  }));
  for (const order of [supports, [...supports].reverse()])
    for (const sign of [1, -1]) {
      const load = (pressure: number) => limitsOfLoad(
        { force: at(0, pressure * sign, 0), moment: zero }, zero, order, NAMED,
      );
      assert.deepEqual(load(large + 2), []);
      assert.deepEqual(load(large + 128).map(({ field }) => field), [sign === 1 ? "load" : "pull"]);
    }
});

test("a reaction parallel to a tilted normal needs no tangential force", () => {
  const zero = at(0, 0, 0);
  const component: number = 1 / Math.sqrt(3);
  const normal = at(component, component, component);
  const contact = { ...pair(normal)[0]!, corners: [zero], friction: 0 };
  assert.deepEqual(limitsOfLoad({ force: normal, moment: zero }, zero, [contact], NAMED), []);
});

test("one corner separates a misplaced force line from a couple along the force", () => {
  const zero = at(0, 0, 0);
  for (const turn of [
    (x: number, y: number, z: number) => at(x, y, z),
    (x: number, y: number, z: number) => at(z, x, y),
  ]) {
    const up = turn(0, 1, 0);
    const contact = { ...pair(up)[0]!, corners: [zero] };
    const reader = prepareBearingReader([contact], turn(0, -1, 0), 1e-6);
    const force = turn(5, 12, 0);
    const load = { force, moment: zero };
    const beside = turn(0, 0, 1);
    // A translation of one metre restores equilibrium. No couple is needed.
    near(acceptStaged(reader.read(load, beside, true)), -1, 1e-9, "distance to the force line");
    assert.deepEqual(limitsOfLoad(load, beside, [contact], NAMED), []);
    // The pitch has zero vertical component but projects to 5 Nm along the force.
    const tilted = { force, moment: turn(13, 0, 0) };
    assert.equal(acceptStaged(reader.read(tilted, zero, true)), -Infinity);
    const limits = limitsOfLoad(tilted, zero, [contact], NAMED);
    assert.deepEqual(limits.map(({ field }) => field), ["moment"]);
    near(limits[0]!.asked!.value, 5, 1e-12, "minimum couple at any centre");
    const couple = limitsOfLoad({ force: zero, moment: tilted.moment }, beside, [contact], NAMED);
    assert.deepEqual(couple.map(({ asked }) => asked?.value), [13]);
  }
});

test("a rounded moment at one supporting contact leaves equilibrium open", () => {
  const zero = at(0, 0, 0);
  const contact = { ...pair(at(0, 1, 0))[0]!, corners: [at(0.1, 0, 0)] };
  const force = at(0, 10, 3);
  // The moment about y is -0.1 × 3. Rounding the product and rounding
  // the decimal moment separately gives two adjacent binary64 numbers.
  const limits = (y: number) => limitsOfLoad({ force, moment: at(0, y, 1) }, zero, [contact], NAMED);
  assert.deepEqual(limits(-0.3), []);
  assert.deepEqual(limits(-0.25).map(({ field }) => field), ["moment"]);
});

test("a twist that the rounding of a load can make is none at a single point, and a real one stays", (): void => {
  const contact = { ...pair(at(0, 1, 0))[0]!, corners: [at(0.1, 0, 0)] };
  const reader = prepareBearingReader([contact], at(0, -9.81, 0), 1e-6);
  // The moment of a force through the point about a centre 0.02 m beside its line: (0.1, -1, -0.02) x (-10, 100, 0).
  const [force, about, plain] = [at(-10, 100, 0), at(0, 1, 0.02), at(2, 0.2, 0)];
  const told = (twist: number, rounding?: { force: number; moment: number }) => {
    const load = { force, moment: { ...plain, y: plain.y + twist }, ...(rounding && { rounding }) };
    return [
      limitsOfLoad(load, about, [contact], NAMED).map(({ field }) => field),
      [true, false].map((exact) => acceptStaged(reader.read(load, about, exact))),
    ] as const;
  };
  const rounding = { force: 1e-13, moment: 1e-12 };
  const [limits, reserves] = told(1e-12, rounding);
  assert.deepEqual(limits, []);
  for (const reserve of reserves) near(reserve, 0, 1e-9, "a point bears what goes through it");
  // Without a bound the same twist counts, and one of 1 N m counts beside any.
  for (const [twist, bound] of [[1e-12, undefined], [1, rounding]] as const) {
    const [passed, missed] = told(twist, bound);
    assert.deepEqual(passed, ["moment"]);
    assert.deepEqual(missed, [-Infinity, -Infinity]);
  }
});

test("parallel supports on different planes defer the moment to the contact solve", () => {
  const [left, right] = pair(at(0, 1, 0));
  const contacts = [{ ...left!, friction: 4 }, { ...right!, friction: 4, corners: [at(0.3, 1, 0)] }];
  // Reactions (200,50,0) and (0,50,200) N each meet the friction limit.
  // About (0,1,0) they give (0,0,185) and (0,-60,15) N m.
  const force = at(200, 100, 200);
  for (const order of [contacts, [...contacts].reverse()]) {
    assert.deepEqual(tell(force, at(0, -60, 200), order), []);
    assert.deepEqual(tell(at(500, 100, 0), at(0, 50, 0), order), [["friction", 4, "1", 5]]);
  }
});

test("sliding uses the moving friction even when the resting coefficient differs", (): void => {
  const up = at(0, 1, 0);
  const sliding = {
    ...pair(up)[0]!, slides: { friction: 0.25, against: at(1, 0, 0) },
  };
  assert.deepEqual(tell(at(40, 100, 0), at(0, 0, 0), [sliding]), [["friction", 0.25, "1", 0.4]]);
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

test("a limit names the contacts that set it, and those whose pull nobody states", (): void => {
  const zero = at(0, 0, 0);
  const address = (relation: number) => ({ path: [`hold-${relation}`], passes: [] });
  const up = at(0, 1, 0);
  const [drawn] = limitsOfLoad({ force: at(0, -30, 0), moment: zero }, at(0, 1, 0), pair(up), NAMED, address);
  assert.deepEqual([drawn!.field, drawn!.contacts, drawn!.unstated], ["pull", [address(0), address(1)], [address(0), address(1)]]);
  // Only the contact that declares no pull is unstated.
  const held = pair(up).map((one, i) => ({ ...one, pull: i === 0 ? 10 : null }));
  const [partly] = limitsOfLoad({ force: at(0, -30, 0), moment: zero }, at(0, 1, 0), held, NAMED, address);
  assert.deepEqual(partly!.unstated, [address(1)]);
  // A limit of another kind states no pull, and an unknown relation is left out.
  const [heavy] = limitsOfLoad(
    { force: at(0, 60, 0), moment: zero }, zero, pair(up).map((one) => ({ ...one, most: 20 })), NAMED,
    (relation) => (relation === 0 ? address(0) : undefined),
  );
  assert.deepEqual([heavy!.field, heavy!.contacts, heavy!.unstated], ["load", [address(0)], undefined]);
});

test("one contact is named where only its own part of the load is beyond it", (): void => {
  const zero = at(0, 0, 0);
  const up = at(0, 1, 0);
  const contacts = pair(up).map((one, i) => ({ ...one, most: i === 0 ? 30 : null }));
  const address = (relation: number) => ({ path: [`hold-${relation}`], passes: [] });
  // 100 N at x = -0.15 puts 75 N on the point at x = -0.3, although both together have no limit.
  const limits = limitsOfLoad({ force: at(0, 100, 0), moment: zero }, at(-0.15, 0, 0), contacts, NAMED, address);
  assert.deepEqual(limits.map(({ field, limit, contacts: named }) => [field, limit.value, named]), [["load", 30, [address(0)]]]);
  assert.ok(Math.abs(limits[0]!.asked!.value - 75) <= 1e-9);
  // At x = 0.15 that point presses 25 N.
  assert.deepEqual(limitsOfLoad({ force: at(0, 100, 0), moment: zero }, at(0.15, 0, 0), contacts, NAMED), []);
});

test("the diameter bound holds for a large regular polygon", (): void => {
  for (const count of [512, 1024]) {
    const corners = Array.from({ length: count }, (_, i) => {
      const angle = (2 * Math.PI * i) / count;
      return at(0.3 * AutoMovieGeometryMath.cos(angle), 0, 0.3 * AutoMovieGeometryMath.sin(angle));
    });
    assert.deepEqual(tell(at(0, 100, 0), at(0, 40, 0), [{ ...pair(at(0, 1, 0))[0]!, corners }]), [
      ["friction", 0.5, "1", Number(((40 * Math.sqrt(3)) / 60).toFixed(9))],
    ]);
  }
});
