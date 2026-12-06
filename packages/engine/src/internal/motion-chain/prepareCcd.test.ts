import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCcd } from "./prepareCcd";
import { prepareLink } from "./prepareLink";
import { prepareReacher } from "./prepareReacher";
import { prepareSegments } from "./prepareSegments";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const origin = { x: 0, y: 0, z: 0 };
const parent = { position: origin, rotation: identity };
const links = [origin, { x: 0, y: -1, z: 0 }, { x: 0, y: -1, z: 0 }].map((position, i) =>
  prepareLink({ link: `l${i}`, rest: { position, rotation: identity }, limit: { type: "free" } }),
);
const reacher = prepareReacher(links, prepareSegments(links, { x: 0, y: -1, z: 0 }));
const start = [identity, identity, identity];

describe("prepareCcd", () => {
  test("never lengthens the residual from pass to pass and meets a reachable target", () => {
    const target = { x: 1.2, y: -1.5, z: 0.4 };
    let previous: number = Infinity;
    for (const iterations of [1, 2, 4, 8, 64]) {
      const { residual } = prepareCcd(reacher, { iterations, tolerance: 0 })({ parent, target }, start);
      assert.ok(residual <= previous + 1e-15, `${iterations}: ${residual} after ${previous}`);
      previous = residual;
    }
    const met = prepareCcd(reacher, { iterations: 256, tolerance: 1e-6 })({ parent, target }, start);
    assert.ok(met.residual <= 1e-6, `${met.residual}`);
    // The reported residual is the tip's actual miss.
    const tip = reacher.joints(reacher.frames({ parent, target }, met.rotations))[3]!;
    assert.ok(Math.abs(Math.hypot(tip.x - target.x, tip.y - target.y, tip.z - target.z) - met.residual) <= 1e-12);
  });

  test("leaves a target beyond the chain's length as it starts", () => {
    const result = prepareCcd(reacher, { iterations: 8, tolerance: 0 })({ parent, target: { x: 0, y: -3.5, z: 0 } }, start);
    assert.deepEqual(result.rotations, start);
    assert.equal(result.residual, 0.5);
  });

  test("stops before any pass when the start is within tolerance", () => {
    const result = prepareCcd(reacher, { iterations: 8, tolerance: 0.1 })({ parent, target: { x: 0.05, y: -2.99, z: 0 } }, start);
    assert.deepEqual(result.rotations, start);
  });
});
