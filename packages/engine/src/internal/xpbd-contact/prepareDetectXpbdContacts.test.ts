import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { prepareDetectXpbdContacts } from "./prepareDetectXpbdContacts";

describe("prepareDetectXpbdContacts", () => {
  it("records signed sphere witnesses in canonical collider order", () => {
    const first: AutoMovieEngineXpbdCollider = sphere(0, ORIGIN, true);
    const second: AutoMovieEngineXpbdCollider = sphere(
      1,
      vector(0.75, 0, 0),
      false,
    );
    first.body.velocity = vector(0.125, 0, 0);

    const read: () => AutoMovieEngineXpbdWorld.IContact[] =
      prepareDetectXpbdContacts(() => true, 0)([first, second]);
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
    const first: AutoMovieEngineXpbdCollider = sphere(0, ORIGIN, true);
    const second: AutoMovieEngineXpbdCollider = sphere(
      1,
      vector(0.75, 0.75, 0),
      false,
    );
    let offered: number = 0;
    const read: () => AutoMovieEngineXpbdWorld.IContact[] =
      prepareDetectXpbdContacts(() => {
        offered++;
        return true;
      }, 0)([first, second]);

    // Each projection overlaps, but the centre distance exceeds one diameter.
    assert.deepEqual(read(), []);
    assert.equal(offered, 1);
  });

  it("preserves filter refusal and recovers on the next exact touch", () => {
    const first: AutoMovieEngineXpbdCollider = sphere(0, ORIGIN, true);
    const second: AutoMovieEngineXpbdCollider = sphere(
      1,
      vector(1, 0, 0),
      false,
    );
    const refusal: Error = new Error("Contact filter refused");
    let allow: boolean = false;
    let rejected: boolean = false;
    const read: () => AutoMovieEngineXpbdWorld.IContact[] =
      prepareDetectXpbdContacts(() => {
        if (!rejected) throw refusal;
        return allow;
      }, 0)([first, second]);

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

function sphere(
  handle: number,
  position: IAutoMovieVector3,
  dynamic: boolean,
): AutoMovieEngineXpbdCollider {
  const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
    handle,
    dynamic,
    position,
    ROTATION,
  );
  return new AutoMovieEngineXpbdCollider(handle, body, SPHERE, 0, 0, true);
}

function vector(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
