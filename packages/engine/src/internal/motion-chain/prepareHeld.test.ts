import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHeld } from "./prepareHeld";
import { prepareLink } from "./prepareLink";

const rest = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const free = prepareLink({ link: "free", rest, limit: { type: "free" } });
// A 10 degree cone about the default twist axis, +y.
const cone = prepareLink({ link: "cone", rest, limit: { type: "cone", swing: 10, twist: { min: -180, max: 180 } } });

describe("prepareHeld", () => {
  test("normalizes each articulation and holds it within its link's limit", () => {
    const s: number = Math.SQRT1_2;
    const [loose, held] = prepareHeld([free, cone])([
      { x: 0, y: 0, z: 0, w: 2 },
      // A quarter-turn swing about +z.
      { x: 0, y: 0, z: s, w: s },
    ]);
    assert.deepEqual(loose, { x: 0, y: 0, z: 0, w: 1 });
    assert.ok(nclose((2 * Math.acos(held!.w) * 180) / Math.PI, 10, 1e-9));
    assert.ok(nclose(held!.z, Math.sin((5 * Math.PI) / 180), 1e-12));
  });

  test("refuses articulations not one per link", () => {
    assert.throws(() => prepareHeld([free, cone])([rest.rotation]), RangeError);
  });
});
