import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { buildXpbdArticulationForest } from "./buildXpbdArticulationForest";
import { prepareXpbdArticulationImpulse } from "./prepareXpbdArticulationImpulse";

describe("buildXpbdArticulationForest", () => {
  it("retains the first parent and routes cycles and kinematic children to loops", () => {
    const root: AutoMovieEngineXpbdBody = makeBody(0, true);
    const middle: AutoMovieEngineXpbdBody = makeBody(1, true);
    const end: AutoMovieEngineXpbdBody = makeBody(2, true);
    const held: AutoMovieEngineXpbdBody = makeBody(3, false);
    const joints: AutoMovieEngineXpbdJoint[] = [
      new AutoMovieEngineXpbdJoint(4, root, middle, JOINT),
      new AutoMovieEngineXpbdJoint(5, middle, end, JOINT),
      new AutoMovieEngineXpbdJoint(6, end, root, JOINT),
      new AutoMovieEngineXpbdJoint(7, held, end, JOINT),
      new AutoMovieEngineXpbdJoint(8, middle, held, JOINT),
    ];
    const forest: AutoMovieEngineXpbdArticulation.IForest =
      buildXpbdArticulationForest(joints);
    assert.deepEqual(forest.loops.map(({ handle }) => handle), [6, 7, 8]);
    assert.deepEqual(forest.roots.map(({ body }) => body.handle), [0, 3]);
    assert.deepEqual(
      forest.rootsByHandle.map((node) => node?.body.handle),
      [0, 0, 0, 3],
    );
    const tree: AutoMovieEngineXpbdArticulation.ITree = forest.roots[0]!.readTree!();
    assert.deepEqual(tree.states.map(({ body }) => body.handle), [0, 1, 2]);
    assert.deepEqual(tree.edges.map(({ parent, child }) => [parent, child]), [[0, 1], [1, 2]]);
  });
});

describe("prepareXpbdArticulationImpulse", () => {
  it("responds to an unjoined dynamic body, skips a kinematic one and refuses singular inertia", () => {
    let forestReads: number = 0;
    const forest: AutoMovieEngineXpbdArticulation.IForest =
      buildXpbdArticulationForest([]);
    const strike = prepareXpbdArticulationImpulse(() => {
      forestReads++;
      return forest;
    });
    const body: AutoMovieEngineXpbdBody = makeBody(0, true);
    const held: AutoMovieEngineXpbdBody = makeBody(1, false);
    strike(body, ZERO, { x: 4, y: 0, z: 0 });
    strike(held, ZERO, { x: 4, y: 0, z: 0 });
    assert.deepEqual(body.velocity, { x: 2, y: 0, z: 0 });
    assert.deepEqual(held.velocity, ZERO);
    assert.equal(forestReads, 1);

    const singular: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
      2,
      true,
      ZERO,
      IDENTITY,
    );
    assert.throws(() => strike(singular, ZERO, { x: 4, y: 0, z: 0 }), {
      message: "A struck articulation has a singular inertia",
    });
  });
});

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const FRAME: IAutoMovieRigidTransform = { position: ZERO, rotation: IDENTITY };
const JOINT: IAutoMoviePhysicalJoint = {
  id: "pivot",
  parent: "base",
  child: "link",
  parentFrame: FRAME,
  childFrame: FRAME,
  axes: [],
};

function makeBody(handle: number, dynamic: boolean): AutoMovieEngineXpbdBody {
  const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
    handle,
    dynamic,
    ZERO,
    IDENTITY,
  );
  body.bodyMass = 2;
  body.inertia = { x: 2, y: 3, z: 4 };
  return body;
}
