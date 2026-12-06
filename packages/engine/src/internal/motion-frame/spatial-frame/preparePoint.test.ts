import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePoint } from "./preparePoint";

const frame = {
  translation: { x: 0, y: 0, z: 5 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  scale: { x: 2, y: 1, z: 1 },
};

describe("preparePoint", () => {
  test("scales, then rotates, then translates: (1, 0, 0) -> (2, 0, 0) -> (0, 0, -2) -> (0, 0, 3)", () => {
    const placed = preparePoint(frame)({ x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(placed.x) < 1e-15 && placed.y === 0 && Math.abs(placed.z - 3) < 1e-15);
  });

  test("writes into a supplied record and returns it", () => {
    const out = { x: 9, y: 9, z: 9 };
    const place = preparePoint(frame, out);
    assert.equal(place({ x: 0, y: 4, z: 0 }), out);
    assert.ok(Math.abs(out.x) < 1e-15 && Math.abs(out.y - 4) < 1e-15 && Math.abs(out.z - 5) < 1e-15);
  });
});
