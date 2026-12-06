import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IDesiredMember } from "./IDesiredMember";
import { half } from "./half";
import { prepareDesired } from "./prepareDesired";

describe("crowd demand", () => {
  it("uses the exterior shoulder half-width for the steering disc", () => {
    const radius = half({
      body: { measure: { shoulderHalfWidth: 0.25, upperArmRadius: 0.0625 } },
    });
    assert.equal(radius, 0.3125);
  });

  it("scales speed by the square root of hip height and has no default latency", () => {
    const read = prepareDesired(
      { input: { seed: "crew", id: "squad" } },
      { gait: "walk" },
    );
    const member: IDesiredMember = {
      index: 1,
      attributes: {},
      proficiency: { type: "level", level: "trained" },
      body: { measure: { hipHeight: 0.25 } },
    };

    const low = read(member);
    const tall = read({ ...member, body: { measure: { hipHeight: 1 } } });
    assert.ok(low.speed > 0);
    assert.ok(Math.abs(tall.speed - 2 * low.speed) < 1e-12);
    assert.equal(low.delay, 0);
    assert.equal(tall.delay, 0);
    read({ ...member, index: 2 });
    assert.deepEqual(read(member), low);
  });
});
