import type { IAutoMovieJointLimitRotation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareLink } from "./prepareLink";
import { prepareReacher } from "./prepareReacher";
import { prepareSegments } from "./prepareSegments";
import { prepareSingle } from "./prepareSingle";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const origin = { x: 0, y: 0, z: 0 };
const parent = { position: origin, rotation: identity };

function single(limit: IAutoMovieJointLimitRotation, point = { x: 1, y: 0, z: 0 }) {
  const links = [prepareLink({ link: "l", rest: { position: origin, rotation: identity }, limit })];
  return prepareSingle(prepareReacher(links, prepareSegments(links, point)));
}

describe("prepareSingle", () => {
  test("turns the link so its point lies on the line to the target", () => {
    const result = single({ type: "free" })({ parent, target: { x: 0, y: 2, z: 0 } }, [identity]);
    // A quarter turn about +z; the 1 m point stops 1 m short of the target.
    assert.ok(nclose(result.rotations[0]!.z, Math.SQRT1_2, 1e-15));
    assert.ok(nclose(result.residual, 1, 1e-15));
  });

  test("holds the turn within the link's limit", () => {
    const result = single({ type: "cone", swing: 30, twist: { min: -180, max: 180 } })(
      { parent, target: { x: 0, y: 2, z: 0 } },
      [identity],
    );
    // The tip stops at 30 degrees: (cos 30, sin 30) against (0, 2).
    const tip = { x: Math.cos(Math.PI / 6), y: 0.5 };
    assert.ok(nclose(result.residual, Math.hypot(tip.x, tip.y - 2), 1e-12));
  });

  test("leaves a link without length, or a target at its origin, as it starts", () => {
    const start = [{ x: 0, y: 0, z: 0.6, w: 0.8 }];
    assert.deepEqual(single({ type: "free" }, origin)({ parent, target: { x: 0, y: 2, z: 0 } }, start).rotations, start);
    assert.deepEqual(single({ type: "free" })({ parent, target: origin }, start).rotations, start);
  });
});
