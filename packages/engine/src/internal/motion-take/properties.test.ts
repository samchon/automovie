import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { properties } from "./properties";

describe("properties", () => {
  test("accepts exactly the listed fields", () => {
    properties({ id: 1, version: 2 }, "p", ["id", "version"]);
  });
  test("refuses an unexpected field before a missing one", () => {
    assert.throws(() => properties({ id: 1, extra: 0 }, "p", ["id", "version"]), { message: "take-schema: p.extra unexpected property" });
    assert.throws(() => properties({ id: 1 }, "p", ["id", "version"]), { message: "take-schema: p.version required property" });
  });
  test("counts an inherited field as missing", () => {
    const inherited = Object.create({ version: 1 }) as Record<string, unknown>;
    inherited.id = 0;
    assert.throws(() => properties(inherited, "p", ["id", "version"]), { message: "take-schema: p.version required property" });
  });
});
