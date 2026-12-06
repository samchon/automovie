import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { XpbdWorldRuntime } from "./XpbdWorldRuntime";
import { readXpbdWorldArm } from "./readXpbdWorldArm";

type IXpbdWorldBindings = ConstructorParameters<typeof XpbdWorldRuntime>[0];

describe("XpbdWorldRuntime", () => {
  it("owns the captured gravity and continues handles after a restore", () => {
    const input: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const owner: IXpbdWorldBindings = bindings();
    const runtime: XpbdWorldRuntime = new XpbdWorldRuntime(owner, input);
    input.y = 8;
    assert.deepEqual(runtime.gravity, { x: 1, y: 2, z: 3 });

    const first: AutoMovieEngineXpbdBody = runtime.createBody(
      true,
      POSE,
      0.5,
    );
    runtime.resume(7);
    const collider: AutoMovieEngineXpbdCollider = runtime.createCollider(
      first,
      SPHERE,
      0,
      0,
      true,
    );
    const second: AutoMovieEngineXpbdBody = runtime.createBody(
      false,
      POSE,
    );
    assert.equal(first.handle, 0);
    assert.equal(first.gravityScale, 0.5);
    assert.equal(collider.handle, 7);
    assert.equal(collider.body, first);
    assert.equal(second.handle, 8);
    assert.deepEqual(owner.bodies, [first, second]);
    assert.deepEqual(owner.colliders, [collider]);
  });

  it("calls prediction on an inactive world after setting the kinematic pose", () => {
    const owner: IXpbdWorldBindings = bindings();
    const runtime: XpbdWorldRuntime = new XpbdWorldRuntime(owner, ORIGIN);
    const body: AutoMovieEngineXpbdBody = runtime.createBody(
      false,
      POSE,
    );
    const next: IAutoMovieVector3 = { x: 1, y: -2, z: 3 };
    body.next = { position: next, rotation: ROTATION };
    const step: ReturnType<XpbdWorldRuntime["prepareStep"]> =
      runtime.prepareStep();
    let calls: number = 0;

    step(() => {
      calls++;
      assert.deepEqual(body.translation(), next);
    });

    assert.equal(calls, 1);
    assert.deepEqual(runtime.lastContacts(), []);
  });

  it("never offers or pairs the bodies a joint joins", () => {
    const owner: IXpbdWorldBindings = bindings();
    const runtime: XpbdWorldRuntime = new XpbdWorldRuntime(
      { ...owner, adoptJoint: (joint) => runtime.adoptJoint(joint) },
      ORIGIN,
    );
    // A triangle 0.15 m on a side: every pair of 0.1 m balls overlaps.
    const bodies: AutoMovieEngineXpbdBody[] = [
      [0, 1],
      [0.15, 1],
      [0.075, 1.13],
    ].map(([x, y]) => {
      const body: AutoMovieEngineXpbdBody = runtime.createBody(true, {
        position: { x: x!, y: y!, z: 0 },
        rotation: ROTATION,
      });
      body.setMass(1, ORIGIN, { x: 0.004, y: 0.004, z: 0.004 }, ROTATION);
      runtime.createCollider(body, { ...SPHERE, radius: 0.1 }, 0.5, 0, false);
      return body;
    });
    runtime.createJoint(
      {
        id: "hinge",
        parent: "first",
        child: "second",
        parentFrame: { position: { x: 0.15, y: 0, z: 0 }, rotation: ROTATION },
        childFrame: POSE,
        axes: [],
      },
      bodies[0]!,
      bodies[1]!,
    );
    const index = (body: AutoMovieEngineXpbdBody): number =>
      bodies.indexOf(body);
    const offered: string[] = [];
    runtime.prepareStep((a, b) => {
      offered.push(`${index(a.body)}:${index(b.body)}`);
      return true;
    })();
    assert.deepEqual(offered, ["0:2", "1:2"]);
    assert.deepEqual(
      [
        ...new Set(
          runtime
            .lastContacts()
            .map(({ a, b }) => `${index(a.body)}:${index(b.body)}`),
        ),
      ],
      ["0:2", "1:2"],
    );
  });
});

describe("readXpbdWorldArm", () => {
  it("rotates a local arm without shifting it by the body's centre", () => {
    const body: AutoMovieEngineXpbdBody = new XpbdWorldRuntime(
      bindings(),
      ORIGIN,
    ).createBody(true, {
      position: { x: 9, y: 8, z: 7 },
      rotation: { x: 0, y: 0, z: 1, w: 0 },
    });
    assert.deepEqual(readXpbdWorldArm(body, { x: 2, y: 3, z: 4 }), {
      x: -2,
      y: -3,
      z: 4,
    });
  });
});

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const POSE: IAutoMovieRigidTransform = { position: ORIGIN, rotation: ROTATION };
const SPHERE: IAutoMoviePhysicalShapeSphere = {
  id: "sphere",
  kind: "sphere",
  material: "solid",
  radius: 0.5,
  transform: POSE,
};

function bindings(): IXpbdWorldBindings {
  return {
    gravity: ORIGIN,
    bodies: [],
    colliders: [],
    joints: [],
    timestep: 1 / 60,
    allowedError: 0.001,
    contactFrequency: 30,
    adoptJoint: () => {
      throw new Error("Isolated world bindings do not add joints");
    },
  };
}
