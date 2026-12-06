import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareProject } from "./prepareProject";

const s: number = Math.SQRT1_2;
const axes = { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } };
// A quarter-turn swing about +z, across the +y twist axis.
const swing = { x: 0, y: 0, z: s, w: s };
const swungDegrees = (q: { w: number }): number => (2 * Math.acos(q.w) * 180) / Math.PI;

describe("prepareProject", () => {
  test("keeps every articulation of a free link", () => {
    assert.equal(prepareProject({ type: "free" }, axes)(swing), swing);
  });

  test("holds a cone's swing at its angle", () => {
    const held = prepareProject({ type: "cone", swing: 25, twist: { min: -180, max: 180 } }, axes)(swing);
    assert.ok(nclose(swungDegrees(held), 25, 1e-9));
  });

  test("holds a swing-twist region at its reach, or a half turn without one", () => {
    const reach = prepareProject({ type: "swing-twist", limit: { reach: 40, twist: { min: -180, max: 180 } } }, axes)(swing);
    assert.ok(nclose(swungDegrees(reach), 40, 1e-9));
    assert.equal(prepareProject({ type: "swing-twist", limit: { twist: { min: -180, max: 180 } } }, axes)(swing), swing);
  });

  test("holds a clinical box on its axes", () => {
    // The swing about +z is pure abduction on these axes.
    const held = prepareProject(
      { type: "clinical", constraint: { flexion: { min: -10, max: 10 }, abduction: { min: -30, max: 30 }, twist: { min: -10, max: 10 } } },
      axes,
    )(swing);
    assert.ok(nclose(swungDegrees(held), 30, 1e-9));
    assert.ok(nclose(held.z, Math.sin(Math.PI / 12), 1e-12));
  });
});
