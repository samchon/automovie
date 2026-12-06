import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanBases } from "./admitHumanBases";

test("admits parts that end on one base or declare none", () => {
  assert.doesNotThrow(() =>
    admitHumanBases([
      prepareHumanPart({ ends: { kind: "lying" } }),
      prepareHumanPart({}),
      prepareHumanPart({ ends: { kind: "lying" } }),
    ]),
  );
});

test("refuses a part ending on a different base at its own index", () => {
  assert.throws(
    () =>
      admitHumanBases([
        prepareHumanPart({ ends: { kind: "lying" } }),
        prepareHumanPart({}),
        prepareHumanPart({ ends: { kind: "standing" } }),
      ]),
    {
      name: "HumanRefusal",
      kind: "parameter",
      axis: "parts[2].ends",
      value: { kind: "standing" },
    },
  );
});
