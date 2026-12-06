import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { prepareDetectXpbdContacts } from "./prepareDetectXpbdContacts";

/** Detection over the colliders, reading their bounds at each call as a substep does. */
function detecting(
  filter: AutoMovieEngineXpbdWorld.Filter,
  colliders: readonly AutoMovieEngineXpbdCollider[],
): () => AutoMovieEngineXpbdWorld.IContact[] {
  const detect = prepareDetectXpbdContacts(filter, 0)(colliders);
  return () => detect(colliders.map((collider) => collider.bounds()));
}

describe("prepareDetectXpbdContacts", () => {
  it("records signed sphere witnesses in canonical collider order", () => {
    const first: AutoMovieEngineXpbdCollider = place(ORIGIN, true, true);
    const second: AutoMovieEngineXpbdCollider = place(
      vector(0.75, 0, 0),
      false,
      true,
    );
    first.body.velocity = vector(0.125, 0, 0);

    const read: () => AutoMovieEngineXpbdWorld.IContact[] = detecting(
      () => true,
      [first, second],
    );
    const points: AutoMovieEngineXpbdWorld.IContact[] = read();
    assert.equal(points.length, 1);
    const contact: AutoMovieEngineXpbdWorld.IContact = points[0]!;
    assert.equal(contact.a, first);
    assert.equal(contact.b, second);
    assert.equal(contact.pair, 0);
    assert.deepEqual(contact.normal, vector(1, 0, 0));
    assert.deepEqual(contact.localA, vector(0.5, 0, 0));
    assert.deepEqual(contact.localB, vector(-0.5, 0, 0));
    assert.equal(contact.detected, -0.25);
    assert.equal(contact.approach, 0.125);
    assert.notEqual(read()[0], contact);
  });

  it("discards an accepted bounds overlap when its spheres have a gap", () => {
    const first: AutoMovieEngineXpbdCollider = place(ORIGIN, true, true);
    const second: AutoMovieEngineXpbdCollider = place(
      vector(0.75, 0.75, 0),
      false,
      true,
    );
    let offered: number = 0;
    const read: () => AutoMovieEngineXpbdWorld.IContact[] = detecting(() => {
      offered++;
      return true;
    }, [first, second]);

    // Each projection overlaps, but the centre distance exceeds one diameter.
    assert.deepEqual(read(), []);
    assert.equal(offered, 1);
  });

  it("reads each collider's pose once for a touching round pair's measure and manifold", () => {
    const solid = (position: IAutoMovieVector3, dynamic: boolean) => {
      const collider: AutoMovieEngineXpbdCollider = place(position, dynamic, false);
      let reads: number = 0;
      const read = collider.bodyPose.bind(collider);
      collider.bodyPose = () => (++reads, read());
      return { collider, reads: () => reads };
    };
    // Spheres of 0.5 m with centres 0.75 m apart: a 0.25 m overlap.
    const first = solid(ORIGIN, true);
    const second = solid(vector(0.75, 0, 0), false);
    const read: () => AutoMovieEngineXpbdWorld.IContact[] = detecting(
      () => true,
      [first.collider, second.collider],
    );
    const contacts: AutoMovieEngineXpbdWorld.IContact[] = read();
    assert.equal(contacts.length, 1);
    assert.equal(contacts[0]!.detected, -0.25);
    assert.deepEqual([first.reads(), second.reads()], [1, 1]);
  });

  it("preserves filter refusal and recovers on the next exact touch", () => {
    const first: AutoMovieEngineXpbdCollider = place(ORIGIN, true, true);
    const second: AutoMovieEngineXpbdCollider = place(
      vector(1, 0, 0),
      false,
      true,
    );
    const refusal: Error = new Error("Contact filter refused");
    let allow: boolean = false;
    let rejected: boolean = false;
    const read: () => AutoMovieEngineXpbdWorld.IContact[] = detecting(() => {
      if (!rejected) throw refusal;
      return allow;
    }, [first, second]);

    assert.throws(read, (error: unknown): boolean => error === refusal);
    rejected = true;
    assert.deepEqual(read(), []);
    allow = true;
    assert.deepEqual(
      read().map(({ detected, pair }) => [detected, pair]),
      [[0, 0]],
    );
  });
});

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const SPHERE: IAutoMoviePhysicalShapeSphere = {
  kind: "sphere",
  id: "sphere",
  material: "solid",
  radius: 0.5,
  transform: { position: ORIGIN, rotation: ROTATION },
};

/** A sphere collider on its own body, built by the world runtime. */
function place(
  position: IAutoMovieVector3,
  dynamic: boolean,
  sensor: boolean,
): AutoMovieEngineXpbdCollider {
  const runtime: XpbdWorldRuntime = new XpbdWorldRuntime(
    {
      gravity: ORIGIN,
      bodies: [],
      colliders: [],
      joints: [],
      timestep: 1 / 60,
      allowedError: 0.001,
      contactFrequency: 30,
      adoptJoint: () => {
        throw new Error("Isolated colliders have no joints");
      },
    },
    ORIGIN,
  );
  return runtime.createCollider(
    runtime.createBody(dynamic, { position, rotation: ROTATION }),
    SPHERE,
    0,
    0,
    sensor,
  );
}

function vector(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
