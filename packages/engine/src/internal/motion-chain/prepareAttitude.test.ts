import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { prepareAttitude } from "./prepareAttitude";
import { prepareLink } from "./prepareLink";
import { prepareReacher } from "./prepareReacher";
import { prepareSegments } from "./prepareSegments";

const s: number = Math.SQRT1_2;
const identity = { x: 0, y: 0, z: 0, w: 1 };
const origin = { x: 0, y: 0, z: 0 };
const parent = { position: origin, rotation: identity };
// A quarter turn about +z carries the foot's -y point onto +x.
const quarterZ = { x: 0, y: 0, z: s, w: s };

function reacher(n: number) {
  const links = [origin, { x: 0, y: -1, z: 0 }, { x: 0, y: -1, z: 0 }]
    .slice(0, n)
    .map((position, i) => prepareLink({ link: `l${i}`, rest: { position, rotation: identity }, limit: { type: "free" } }));
  return prepareReacher(links, prepareSegments(links, { x: 0, y: -0.25, z: 0 }));
}

describe("prepareAttitude", () => {
  test("brings the tip's origin to where the attitude puts it and takes that attitude", () => {
    const placed = reacher(3);
    const goal = { parent, target: { x: 0.9, y: -1.2, z: 0 }, pole: { x: 1, y: 0, z: 0 } };
    const result = prepareAttitude(placed, { type: "twoBone" })(goal, [identity, identity, identity], quarterZ);
    assert.ok(result.residual <= 1e-9, `${result.residual}`);
    assert.ok(nclose(result.turn!, 0, 1e-5));
    assert.ok(qclose(placed.frames(goal, result.rotations)[2]!.rotation, quarterZ, 1e-12));
  });

  test("turns a single link to the attitude and reports the point's miss", () => {
    const placed = reacher(1);
    const result = prepareAttitude(placed, { type: "ccd", iterations: 4, tolerance: 0 })(
      { parent, target: { x: 0.25, y: 0, z: 0 } },
      [identity],
      { x: 0, y: 0, z: 2 * s, w: 2 * s },
    );
    assert.ok(qclose(result.rotations[0]!, quarterZ, 1e-12));
    assert.ok(nclose(result.residual, 0, 1e-12));
    const missed = prepareAttitude(placed, { type: "ccd", iterations: 4, tolerance: 0 })(
      { parent, target: { x: 0, y: 0.25, z: 0 } },
      [identity],
      quarterZ,
    );
    assert.ok(nclose(missed.residual, Math.SQRT2 * 0.25, 1e-12));
  });
});
