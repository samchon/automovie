import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { contactWindowSocket } from "./contactWindowSocket";

describe("contactWindowSocket", () => {
  test("selects no socket when none is given", () => {
    assert.equal(contactWindowSocket(undefined), undefined);
  });

  test("selects a sole socket by its name", () => {
    assert.deepEqual(contactWindowSocket("ball"), { type: "named", name: "ball" });
  });

  test("keeps a selection that names its type", () => {
    const named = { type: "named" as const, name: "heel" as const };
    assert.equal(contactWindowSocket(named), named);
  });

  test("selects a saved bare point as an ankle-local point", () => {
    const point = { x: 0, y: -0.06, z: 0.12 };
    assert.deepEqual(contactWindowSocket(point), { type: "point", point });
  });
});
