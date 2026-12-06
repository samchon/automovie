import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSteerCrowdContact } from "./prepareSteerCrowdContact";

describe("prepareSteerCrowdContact", () => {
  test("pushes along the normal by the body coefficient times depth", () => {
    const law = prepareSteerCrowdContact({ body: 100, friction: 0, speed: 3 });
    assert.equal(law.speed, 3);
    assert.deepEqual(law.acceleration!(0.1, 1, 0, 0, 0), { x: 10, z: 0 });
  });

  test("opposes the tangential slide by friction times depth, whatever the tangent's sign", () => {
    // Normal +X; tangent ±Z. A slide of 2 m/s along +Z is resisted along -Z.
    const law = prepareSteerCrowdContact({ body: 0, friction: 50, speed: 1 });
    const push = law.acceleration!(0.2, 1, 0, 0, 2);
    assert.equal(push.x, 0);
    assert.equal(push.z, -20);
    const flipped = law.acceleration!(0.2, -1, 0, 0, 2);
    assert.equal(flipped.z, -20);
  });

  test("has no acceleration without coefficients and refuses invalid ones", () => {
    assert.deepEqual(prepareSteerCrowdContact({ body: 0, friction: 0, speed: 2 }), { speed: 2 });
    assert.throws(() => prepareSteerCrowdContact({ body: -1, friction: 0, speed: 2 }));
    assert.throws(() => prepareSteerCrowdContact({ body: 1, friction: -1, speed: 2 }));
    assert.throws(() => prepareSteerCrowdContact({ body: 1, friction: 1, speed: 0 }));
  });
});
