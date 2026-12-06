import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { commitXpbdArticulationSupport } from "./commitXpbdArticulationSupport";

describe("commitXpbdArticulationSupport", () => {
  test("adds each held impulse to its contact's normal or tangent total", () => {
    const first = { velocityImpulse: 1, tangentImpulse: 0.5 };
    const second = { velocityImpulse: 0, tangentImpulse: 0 };
    const held = {
      response: {},
      records: [
        { contact: first, normal: true, impulse: 2 },
        { contact: first, normal: false, impulse: 0.25 },
        { contact: second, normal: false, impulse: -1 },
      ],
    } as unknown as AutoMovieEngineXpbdArticulation.IHeld;
    commitXpbdArticulationSupport(held);
    assert.deepEqual(first, { velocityImpulse: 3, tangentImpulse: 0.75 });
    assert.deepEqual(second, { velocityImpulse: 0, tangentImpulse: -1 });
  });
});
