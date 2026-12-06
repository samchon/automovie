import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareAimed } from "./prepareAimed";
import { prepareLink } from "./prepareLink";

const s: number = Math.SQRT1_2;
const identity = { x: 0, y: 0, z: 0, w: 1 };
const quarterZ = { x: 0, y: 0, z: s, w: s };
const links = [prepareLink({ link: "head", rest: { position: { x: 0, y: 1, z: 0 }, rotation: identity }, limit: { type: "free" } })];
const parent = { position: { x: 0, y: 0, z: 0 }, rotation: identity };

describe("prepareAimed", () => {
  test("aims the tip's own axis from its origin", () => {
    const ray = prepareAimed(links, { x: 3, y: 0, z: 0 }, undefined).read(parent, [quarterZ]);
    assert.ok(vclose(ray.origin, { x: 0, y: 1, z: 0 }, 1e-15));
    assert.ok(vclose(ray.direction, { x: 0, y: 1, z: 0 }, 1e-15));
  });

  test("aims an axis held at an offset in the tip", () => {
    const aimed = prepareAimed(links, { x: 1, y: 0, z: 0 }, { position: { x: 0.5, y: 0, z: 0 }, rotation: quarterZ });
    // The offset turns +x onto +y; the tip's quarter turn then carries the
    // offset onto +y and the axis onto -x.
    const ray = aimed.read(parent, [quarterZ]);
    assert.ok(vclose(ray.origin, { x: 0, y: 1.5, z: 0 }, 1e-15));
    assert.ok(vclose(ray.direction, { x: -1, y: 0, z: 0 }, 1e-15));
  });

  test("refuses a zero axis", () => {
    assert.throws(() => prepareAimed(links, { x: 0, y: 0, z: 0 }, undefined), RangeError);
  });
});
