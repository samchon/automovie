import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFormationFrame } from "./prepareFormationFrame";

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-14;
const rest = { translation: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0, spacingScale: { lateral: 1, depth: 1 } };

describe("prepareFormationFrame", () => {
  test("round-trips a world point through the unit's local frame at rest", () => {
    const frame = prepareFormationFrame({ x: 4, y: 1, z: -2 }, 30);
    for (const point of [
      { x: 4, y: 1, z: -2 },
      { x: 7, y: 0, z: 3 },
      { x: -1, y: 2, z: -9 },
    ]) {
      const back = frame.at(rest).point(frame.local(point));
      assert.ok(close(back.x, point.x) && close(back.y, point.y) && close(back.z, point.z), JSON.stringify(back));
    }
  });

  test("measures local coordinates from the anchor in the unit's axes", () => {
    // Facing 90 degrees puts the unit's front (+Z) on world +X.
    const local = prepareFormationFrame({ x: 4, y: 0, z: -2 }, 90).local({ x: 7, y: 5, z: -2 });
    assert.ok(close(local.x, 0) && close(local.z, 3), JSON.stringify(local));
    assert.equal(local.y, 5);
  });

  test("turns offsets by the base heading plus the motion's facing offset", () => {
    const offset = prepareFormationFrame({ x: 0, y: 0, z: 0 }, 45).at({ ...rest, facingOffsetDeg: 45 })
      .offset({ x: 0, y: 1, z: 1 });
    assert.ok(close(offset.x, 1) && close(offset.z, 0), JSON.stringify(offset));
    assert.equal(offset.y, 1);
  });
});
