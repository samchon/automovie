import type { IAutoMovieJointLimitRotation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { reachOf } from "./reachOf";

const rest = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const reach = (limit: IAutoMovieJointLimitRotation): number => reachOf({ link: "l", rest, limit });

describe("reachOf", () => {
  test("reads a free link as a half turn and a cone by its swing", () => {
    assert.equal(reach({ type: "free" }), 180);
    assert.equal(reach({ type: "cone", swing: 35, twist: { min: 0, max: 0 } }), 35);
  });

  test("reads a swing-twist region by its reach, or a half turn without one", () => {
    assert.equal(reach({ type: "swing-twist", limit: { reach: 70, twist: { min: 0, max: 0 } } }), 70);
    assert.equal(reach({ type: "swing-twist", limit: { twist: { min: 0, max: 0 } } }), 180);
  });

  test("reads a clinical box by its widest corner's swing, under its cap", () => {
    // cos(s/2) = cos(f/2)·cos(a/2) at the corner (90, 60).
    const corner: number = (2 * Math.acos(Math.cos(Math.PI / 4) * Math.cos(Math.PI / 6)) * 180) / Math.PI;
    const constraint = { flexion: { min: -90, max: 40 }, abduction: { min: -10, max: 60 }, twist: null };
    assert.ok(nclose(reach({ type: "clinical", constraint }), corner, 1e-12));
    assert.equal(reach({ type: "clinical", constraint: { ...constraint, swingDeg: 50 } }), 50);
    assert.ok(nclose(reach({ type: "clinical", constraint: { ...constraint, swingDeg: 170 } }), corner, 1e-12));
  });
});
