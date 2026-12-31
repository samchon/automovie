import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsMassSupport } from "./AutoMovieKinematicsMassSupport";

const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const pad: AutoMovieKinematicsMassSupport.IContact = {
  relation: 3, normal: { ...zero, y: 1 }, friction: 0.62, most: null, share: null,
  force: null, habit: null, pull: null,
  corners: [-0.1, 0.1].flatMap((x) => [-0.1, 0.1].map((z) => ({ x, y: 0, z }))),
};

/** A single level support under a mass. The line of action meets its centre
 * when centre.x equals horizontal acceleration divided by gravity at unit height.
 * The limits below are measured demands, isolated from the motion that asked for them.
 */
function measure(mass: number, x: number, acceleration: IAutoMovieVector3, contact = pad) {
  return acceptStaged(AutoMovieKinematicsMassSupport.measure({
    mass, centre: { x, y: 1, z: 0 }, gravity: { ...zero, y: -9.81 },
    acceleration, turning: zero, force: zero, moment: zero,
    contacts: [contact], tolerance: 1e-6, loads: true,
  }));
}

test.each([
  ["stance", 62, 0.9140391872240874],
  ["guard", 118.3, 0.9476206416725841],
  ["sway", 62, 1.7691714206947136],
  ["reaction", 62, 2.2971810951715437],
] as const)("the %s force exceeds skin friction with no tipping moment", (_, mass, ratio) => {
  for (const sign of [-1, 1]) {
    const ask = (lean: number) => measure(mass, sign * lean, { ...zero, x: 9.81 * sign * lean });
    for (const lean of [ratio, 0.6201]) {
      const denied = ask(lean);
      assert.equal(denied.reserve, -Infinity);
      assert.equal(denied.loads, null);
      assert.deepEqual([...denied.binding], [3]);
    }
    const enough = ask(0.6199);
    assert.ok(enough.reserve > 0);
    const load = enough.loads?.[0];
    assert.ok(load);
    assert.ok(Math.abs(load.force.x - sign * 0.6199 * mass * 9.81) <= 1e-6);
    assert.ok(Math.abs(load.force.y - mass * 9.81) <= 1e-6);
  }
});

test.each([4818.638137443984, 231.62105096976987])("the floor cannot pull down by %i N", (pull) => {
  const mass = 62;
  const acceleration = { ...zero, y: -9.81 - pull / mass };
  const ask = (limit: number) => measure(mass, 0, acceleration, { ...pad, pull: limit, corners: [zero] });
  for (const limit of [0, pull - 1]) {
    const denied = ask(limit);
    assert.equal(denied.reserve, -Infinity);
    assert.equal(denied.loads, null);
  }
  const allowed = ask(pull + 1);
  assert.ok(allowed.reserve >= 0);
  assert.ok(allowed.loads && Math.abs(allowed.loads[0]!.force.y + pull) < 1e-6);
});

test.each([0.3326467122425726, 0.09699929192577746])("the missing support is %f m beyond a pad", (miss) => {
  for (const sign of [-1, 1]) {
    const short = measure(62, sign * (0.1 + miss), zero);
    assert.ok(Math.abs(short.reserve + miss) <= 1e-6);
    assert.equal(short.loads, null);
    assert.ok(Math.abs(short.toward.x - sign) <= 1e-6);
    const inside = measure(62, sign * 0.099, zero);
    assert.ok(Math.abs(inside.reserve - 0.001) <= 1e-6);
    assert.ok(inside.loads);
  }
});
