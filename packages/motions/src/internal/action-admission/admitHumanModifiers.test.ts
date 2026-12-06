import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanModifiers } from "./admitHumanModifiers";

test("returns the modifier names of the base and parts in order", () => {
  assert.deepEqual(
    admitHumanModifiers([
      prepareHumanPart({ modifiers: ["breath"] }),
      prepareHumanPart({}),
      prepareHumanPart({ modifiers: ["nod", "sway"] }),
    ]),
    ["breath", "nod", "sway"],
  );
});

test("refuses a modifier named as an earlier one at the later part's name", () => {
  assert.throws(
    () =>
      admitHumanModifiers([
        prepareHumanPart({}),
        prepareHumanPart({ modifiers: ["nod"] }),
        prepareHumanPart({ modifiers: ["sway", "nod"] }),
      ]),
    {
      name: "HumanRefusal",
      kind: "parameter",
      axis: "parts[1].modifiers[1].name",
      value: "nod",
    },
  );
});
