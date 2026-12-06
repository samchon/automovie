import type { IAutoMovieVector3 } from "@automovie/interface";

import { incomingVelocity } from "./incomingVelocity";

import { CONTACT } from "../../action-placement/human-segment-clock/CONTACT";
import type { IHumanSweptWeapon } from "../IHumanSweptWeapon";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

/** A weapon whose point travels along `path` over [start, end]. */
function weapon(start: number, end: number, path: (t: number) => IAutoMovieVector3): IHumanSweptWeapon {
  return {
    id: "fist",
    owner: "a",
    radius: 0.05,
    start,
    end,
    position: path,
    tail: path,
    carried: (t: number) => ({ position: path(t) }),
  };
}

test("differences backward over one contact step inside the span", () => {
  // x = t^2 differenced over [t - h, t] gives 2t - h.
  const swept: IHumanSweptWeapon = weapon(0, 2, (t: number) => ({ x: t * t, y: 0, z: 0 }));
  const v: IAutoMovieVector3 = incomingVelocity(swept, 1);
  assert.ok(Math.abs(v.x - (2 - CONTACT)) < 1e-9);
  assert.equal(v.y, 0);
  assert.equal(v.z, 0);
});

test("differences forward at the span's opening", () => {
  // At t = start the step runs [start, start + h]: 2 start + h.
  const swept: IHumanSweptWeapon = weapon(0.5, 2, (t: number) => ({ x: t * t, y: 0, z: 0 }));
  assert.ok(Math.abs(incomingVelocity(swept, 0.5).x - (1 + CONTACT)) < 1e-9);
});

test("reads a straight path's constant velocity anywhere, and none on an empty span", () => {
  const line = (t: number): IAutoMovieVector3 => ({ x: 3 * t, y: -2 * t, z: 1 });
  for (const t of [0, 0.25, 1]) {
    const v: IAutoMovieVector3 = incomingVelocity(weapon(0, 1, line), t);
    assert.ok(Math.abs(v.x - 3) < 1e-9 && Math.abs(v.y + 2) < 1e-9 && v.z === 0, `t ${t}`);
  }
  assert.deepEqual(incomingVelocity(weapon(1, 1, line), 1), { x: 0, y: 0, z: 0 });
});
