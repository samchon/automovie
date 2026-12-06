import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanTools } from "./admitHumanTools";

const SPOON = { prop: "spoon", side: "right", tip: "tip" } as const;

test("admits parts that wield the same tool or none", () => {
  assert.doesNotThrow(() =>
    admitHumanTools([
      prepareHumanPart({ wields: SPOON }),
      prepareHumanPart({}),
      prepareHumanPart({ wields: { ...SPOON } }),
    ]),
  );
});

test("refuses a second tool and offers the first", () => {
  assert.throws(
    () =>
      admitHumanTools([
        prepareHumanPart({}),
        prepareHumanPart({ wields: SPOON }),
        prepareHumanPart({ wields: { prop: "fork", side: "left", tip: "tip" } }),
      ]),
    {
      name: "HumanRefusal",
      kind: "parameter",
      axis: "parts[1].wields",
      feasible: { kind: "alternatives", values: ["spoon"] },
    },
  );
});
