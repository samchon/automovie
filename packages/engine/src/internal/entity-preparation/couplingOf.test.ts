import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { couplingOf } from "./couplingOf";

describe("couplingOf", (): void => {
  test("preserves ratio couplings and optional reversibility flags without adding undefined keys", (): void => {
    const ratio = couplingOf({ type: "ratio", id: "gear-a", ratio: -1.5 });
    assert.deepEqual(ratio, { type: "ratio", leader: "gear-a", ratio: -1.5 });
    assert.equal("reversible" in ratio, false);

    const reversibleTable = couplingOf({
      type: "table",
      id: "rack",
      reversible: false,
      table: [
        { leader: 0, follower: 0 },
        { leader: 0.5, follower: 1.2 },
      ],
    });
    assert.deepEqual(reversibleTable, {
      type: "table",
      leader: "rack",
      reversible: false,
      points: [
        { leader: 0, follower: 0 },
        { leader: 0.5, follower: 1.2 },
      ],
    });
  });
});
