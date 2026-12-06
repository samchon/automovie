import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAgent } from "./IAgent";
import type { IFollowResult } from "./IFollowResult";
import { pathOf } from "./pathOf";
import { prepareFollow } from "./prepareFollow";

/** A walker from the origin to 10 m down +x. */
const AGENT: IAgent = {
  at: { x: 0, y: 0, z: 0 },
  goal: [{ x: 10, y: 0, z: 0 }],
  radius: 0.25,
  speed: 1.3,
  start: 0,
};

describe("prepareFollow", () => {
  test("slows linearly within `arrival` seconds of desired travel from the destination", () => {
    const speed: number = 1.3;
    const arrival: number = 2;
    const follow = prepareFollow(pathOf(AGENT), speed, 1, arrival);
    // The slowing distance is speed * arrival = 2.6 m from the destination.
    const far: IFollowResult = follow(10 - 2.625, 0);
    assert.equal(far.x, 1);
    assert.equal(far.speed, speed);
    assert.equal(follow(0, 0).speed, speed);
    for (const remaining of [2.6 * 0.75, 1.3, 0.65, 0.01])
      assert.ok(
        Math.abs(follow(10 - remaining, 0).speed - remaining / arrival) <=
          1e-12,
        `${remaining} m: ${follow(10 - remaining, 0).speed}`,
      );
  });

  test("brings a relaxed walker to rest without passing its destination", () => {
    // Inside the slowing distance the desired speed is r / arrival, so a
    // walker relaxing toward it with time `tau` obeys
    //   r'' + r' / tau + r / (tau * arrival) = 0,
    // critically damped when arrival = 4 tau: RELAXATION 0.5 s, ARRIVAL 2 s.
    // Entering at r0 = speed * arrival with r'(0) = -speed, the closed form
    // r(t) = (r0 + (r0 / (2 tau) - speed) t) exp(-t / (2 tau)) stays positive.
    const speed: number = 1.3;
    const tau: number = 0.5;
    const arrival: number = 2;
    const follow = prepareFollow(pathOf(AGENT), speed, 1, arrival);
    const h: number = 1 / 1000;
    let x: number = 0;
    let v: number = 0;
    let farthest: number = 0;
    for (let step: number = 0; step < 40_000; step++) {
      const wanted: IFollowResult = follow(x, 0);
      v += (h * (wanted.x * wanted.speed - v)) / tau;
      x += h * v;
      farthest = Math.max(farthest, x);
    }
    assert.ok(farthest <= 10 + 1e-6, `passed the destination at ${farthest} m`);
    assert.ok(10 - x <= 1e-3, `stopped ${10 - x} m short`);
  });
});
