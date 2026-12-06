import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { relateRespondXpbdArticulation } from "./relateRespondXpbdArticulation";

describe("relateRespondXpbdArticulation", () => {
  test("reads the relative rotation and the child anchor's gap from the parent anchor", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const relative = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const joint = {
      relation: () => relative,
      parent: { center: { x: 0, y: 1, z: 0 }, orientation: identity, centerOfMass: { x: 0, y: 0, z: 0 } },
      child: { center: { x: 0, y: 0.5, z: 0 }, orientation: identity, centerOfMass: { x: 0, y: 0, z: 0 } },
      parentFrame: () => ({ position: { x: 0, y: -0.25, z: 0 }, rotation: identity }),
      childFrame: () => ({ position: { x: 0, y: 0.2, z: 0 }, rotation: identity }),
    } as unknown as AutoMovieEngineXpbdJoint;
    const relation = relateRespondXpbdArticulation(joint);
    assert.equal(relation.relative, relative);
    assert.ok(Math.abs(relation.gap.y - (0.7 - 0.75)) < 1e-12 && Math.abs(relation.gap.x) < 1e-12);
  });
});
