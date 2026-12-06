import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAdmitSwingTwist } from "./prepareAdmitSwingTwist";

function half(degrees: number): [number, number] {
  return [Math.sin((degrees * Math.PI) / 360), Math.cos((degrees * Math.PI) / 360)];
}

describe("prepareAdmitSwingTwist", () => {
  const read = prepareAdmitSwingTwist({ x: 0, y: 0, z: 1 });

  test("reads a turn about the axis as pure twist and one across it as pure swing", () => {
    const [s, c] = half(40);
    const twisted = read({ x: 0, y: 0, z: s, w: c });
    assert.ok(Math.abs(twisted.swing) <= 1e-9 && Math.abs(twisted.twist - 40) <= 1e-9);
    const swung = read({ x: s, y: 0, z: 0, w: c });
    assert.ok(Math.abs(swung.swing - 40) <= 1e-9 && Math.abs(swung.twist) <= 1e-9);
  });

  test("wraps the twist into (-180, 180] and reads the antipodal quaternion alike", () => {
    const [s, c] = half(200);
    const wrapped = read({ x: 0, y: 0, z: s, w: c });
    assert.ok(Math.abs(wrapped.twist + 160) <= 1e-9);
    const [s2, c2] = half(-30);
    const negated = read({ x: 0, y: 0, z: -s2, w: -c2 });
    // -q gives 2 atan2(sin 15, -cos 15) = 330, wrapped to -30.
    assert.ok(Math.abs(negated.twist + 30) <= 1e-9);
  });

  test("reads a half swing with no twist component as 180 degrees of swing", () => {
    assert.deepEqual(read({ x: 1, y: 0, z: 0, w: 0 }), { swing: 180, twist: 0 });
  });
});
