import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { prepareSettledHumanObjectTravel } from "./prepareSettledHumanObjectTravel";

describe("prepareSettledHumanObjectTravel", () => {
  test("selects the latest begun writer per leader, clamps past writer.end, and stops before unbegun leaders", () => {
    assert.equal(prepareSettledHumanObjectTravel([])(1.0), undefined);

    const travel = prepareSettledHumanObjectTravel([
      {
        articulation: "hinge",
        leader: "hinge",
        start: 1.0,
        end: 2.0,
        travel: (t) => 45 * (t - 1.0),
      },
      {
        articulation: "latch",
        leader: "latch",
        start: 1.5,
        end: 2.5,
        travel: (t) => 10 * (t - 1.5),
      },
      {
        articulation: "hinge",
        leader: "hinge",
        start: 3.0,
        end: 4.0,
        travel: (t) => 45 - 45 * (t - 3.0),
      },
    ]);

    assert.deepEqual(travel(0.5), {});
    assert.ok(nclose(travel(1.2)!.hinge!, 9, 1e-12));
    assert.deepEqual(travel(2.5), { hinge: 45, latch: 10 });
    assert.deepEqual(travel(3.5), { hinge: 22.5, latch: 10 });
  });
});
