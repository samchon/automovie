import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { aimTurn } from "./aimTurn";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const origin = { x: 0, y: 0, z: 0 };
const ray = { origin, direction: { x: 1, y: 0, z: 0 } };
const goal = (target: { x: number; y: number; z: number }, up?: { x: number; y: number; z: number }) => ({
  base: [identity],
  parent: { position: origin, rotation: identity },
  target,
  ...(up === undefined ? {} : { up }),
});

describe("aimTurn", () => {
  test("turns about the normalized cross product by the angle between", () => {
    const turn = aimTurn(ray, goal({ x: 0, y: 2, z: 0 }));
    assert.ok(vclose(turn.axis, { x: 0, y: 0, z: 1 }, 1e-15));
    assert.ok(nclose(turn.degrees, 90, 1e-12));
  });

  test("keeps the aimed axis with no turn for a target ahead", () => {
    assert.deepEqual(aimTurn(ray, goal({ x: 5, y: 0, z: 0 })), {
      axis: ray.direction,
      degrees: 0,
    });
  });

  test("turns a half turn about the part of up across the aim for a target behind", () => {
    const turn = aimTurn(ray, goal({ x: -5, y: 0, z: 0 }, { x: 3, y: 0, z: 4 }));
    assert.deepEqual(turn, { axis: { x: 0, y: 0, z: 1 }, degrees: 180 });
  });

  test("refuses a target behind without an up, or with an up along the aim", () => {
    assert.throws(() => aimTurn(ray, goal({ x: -5, y: 0, z: 0 })), RangeError);
    assert.throws(
      () => aimTurn(ray, goal({ x: -5, y: 0, z: 0 }, { x: -2, y: 0, z: 0 })),
      RangeError,
    );
  });
});
