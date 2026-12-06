import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { replaceXpbdSnapshotJsonValue } from "./replaceXpbdSnapshotJsonValue";
import { reviveXpbdSnapshotJsonValue } from "./reviveXpbdSnapshotJsonValue";

describe("XPBD snapshot JSON", () => {
  it("encodes signed zero in its place in the JSON without changing other values", () => {
    assert.equal(
      JSON.stringify(
        { values: [-0, 0, -1, "\u0000-00", null] },
        replaceXpbdSnapshotJsonValue,
      ),
      '{"values":["\\u0000-0",0,-1,"\\u0000-00",null]}',
    );
  });

  it("revives precisely the reserved marker as negative zero", () => {
    const parsed: unknown = JSON.parse(
      '["\\u0000-0",0,"-0","\\u0000-00",{"marker":true}]',
      reviveXpbdSnapshotJsonValue,
    );
    assert.deepEqual(parsed, [-0, 0, "-0", "\u0000-00", { marker: true }]);
  });
});
