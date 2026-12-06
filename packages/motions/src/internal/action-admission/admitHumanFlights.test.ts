import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanFlights } from "./admitHumanFlights";

const NONE = prepareHumanPart({});
const ONE = prepareHumanPart({ flights: 1 });

test("admits one flight in the base or in one part", () => {
  assert.doesNotThrow(() => admitHumanFlights(ONE, [NONE]));
  assert.doesNotThrow(() => admitHumanFlights(NONE, [NONE, ONE]));
});

test("refuses a second flight, the base's counted", () => {
  for (const [base, parts] of [
    [NONE, [ONE, ONE]],
    [ONE, [ONE]],
  ] as const)
    assert.throws(() => admitHumanFlights(base, parts), {
      name: "HumanRefusal",
      kind: "affordance",
      axis: "flight",
    });
});
