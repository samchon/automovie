import type { IAutoMovieJointAxes, IAutoMovieJointLimitRotation, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareLink } from "./prepareLink";
import { prepareReacher } from "./prepareReacher";
import { prepareSegments } from "./prepareSegments";
import { prepareTwoBone } from "./prepareTwoBone";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const parent = { position: origin, rotation: identity };
const axes: IAutoMovieJointAxes = { flexion: { x: 0, y: 0, z: 1 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 1, z: 0 } };

/** Two 1 m links hanging along -y from the origin. */
function reacher(second: IAutoMovieJointLimitRotation = { type: "free" }, length: number = 1) {
  const links = [
    prepareLink({ link: "upper", rest: { position: origin, rotation: identity }, limit: { type: "free" } }),
    prepareLink({ link: "lower", rest: { position: { x: 0, y: -length, z: 0 }, rotation: identity }, limit: second, axes }),
  ];
  return prepareReacher(links, prepareSegments(links, { x: 0, y: -1, z: 0 }));
}

describe("prepareTwoBone", () => {
  test("places the middle joint where both lengths meet, on the pole's side", () => {
    const placed = reacher();
    // d = √2, so the law of cosines puts the middle joint 45° off the line
    // toward the pole, at (1, 0, 0).
    const goal = { parent, target: { x: 1, y: -1, z: 0 }, pole: { x: 1, y: 0, z: 0 } };
    const result = prepareTwoBone(placed)(goal, [identity, identity]);
    assert.ok(result.residual <= 1e-12, `${result.residual}`);
    assert.deepEqual(result.span, { near: 0, far: 2 });
    assert.ok(vclose(placed.frames(goal, result.rotations)[1]!.position, { x: 1, y: 0, z: 0 }, 1e-12));
  });

  test("bends a hinge about its own axis, normal to the bend plane", () => {
    const hinge: IAutoMovieJointLimitRotation = {
      type: "clinical",
      constraint: { flexion: { min: -180, max: 180 }, abduction: null, twist: null },
    };
    const result = prepareTwoBone(reacher(hinge))(
      { parent, target: { x: 1, y: -1, z: 0 }, pole: { x: 1, y: 0, z: 0 } },
      [identity, identity],
    );
    assert.ok(result.residual <= 1e-9, `${result.residual}`);
    const lower = result.rotations[1]!;
    assert.ok(Math.abs(lower.x) <= 1e-12 && Math.abs(lower.y) <= 1e-12);
    // The segments meet at a right angle.
    assert.ok(nclose((2 * Math.acos(Math.abs(lower.w)) * 180) / Math.PI, 90, 1e-9));
  });

  test("leaves a target beyond the span or inside the folded reach unreached, reporting the span", () => {
    const placed = reacher(undefined, 0.5);
    for (const target of [
      { x: 0, y: -2, z: 0 },
      { x: 0.1, y: -0.2, z: 0 },
    ]) {
      const start = [identity, identity];
      const result = prepareTwoBone(placed)({ parent, target, pole: { x: 1, y: 0, z: 0 } }, start);
      assert.deepEqual(result.rotations, start);
      assert.deepEqual(result.span, { near: 0.5, far: 1.5 });
    }
  });

  test("refuses a bend plane it cannot name", () => {
    const placed = reacher();
    assert.throws(() => prepareTwoBone(placed)({ parent, target: { x: 0, y: -1.5, z: 0 } }, [identity, identity]), RangeError);
    assert.throws(
      () => prepareTwoBone(placed)({ parent, target: { x: 0, y: -1.5, z: 0 }, pole: { x: 0, y: -5, z: 0 } }, [identity, identity]),
      RangeError,
    );
  });

  test("refuses a link without length", () => {
    assert.throws(() => prepareTwoBone(reacher(undefined, 0)), RangeError);
  });
});
