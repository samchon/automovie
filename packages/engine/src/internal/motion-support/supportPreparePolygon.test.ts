import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { supportPreparePolygon } from "./supportPreparePolygon";

describe("supportPreparePolygon", () => {
  test("keeps only the plan hull of the contacts", () => {
    const contacts = [
      { x: 0, y: 1, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 1, y: 5, z: 1 },
      { x: 2, y: 0, z: 2 }, { x: 0, y: 0, z: 2 },
    ];
    const hull = supportPreparePolygon()(contacts);
    assert.equal(hull.length, 4);
    assert.ok(!hull.some((v) => v.x === 1 && v.z === 1));
    for (const corner of [[0, 0], [2, 0], [2, 2], [0, 2]])
      assert.ok(hull.some((v) => v.x === corner[0] && v.z === corner[1]));
  });
  test("returns copies the caller may change", () => {
    const contacts = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }];
    const hull = supportPreparePolygon()(contacts);
    for (const v of hull) assert.ok(!contacts.includes(v));
  });
});
