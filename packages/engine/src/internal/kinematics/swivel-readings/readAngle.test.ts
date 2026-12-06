import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readAngle } from "./readAngle";

const S = { a: 1, b: 2, c: 3 };

describe("readAngle", () => {
  test("keeps a typed reading as it is", () => {
    const typed = { type: "middle" as const, sine: S };
    assert.equal(readAngle(typed), typed);
  });

  test("types a legacy middle or outer reading by its fields", () => {
    assert.deepEqual(readAngle({ sine: S }), { type: "middle", sine: S });
    assert.deepEqual(readAngle({ x: S, y: S, turn: -1 }), { type: "outer", x: S, y: S, turn: -1 });
  });
});
