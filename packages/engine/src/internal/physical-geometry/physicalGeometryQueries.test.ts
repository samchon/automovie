import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeSphere,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { createNativePhysicalGeometryQueries } from "./createNativePhysicalGeometryQueries";
import { preparePhysicalGeometryContact } from "./preparePhysicalGeometryContact";
import { preparePhysicalGeometryShape } from "./preparePhysicalGeometryShape";

type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;
type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;

describe("native physical geometry queries", () => {
  it("returns exact decimal sphere tangency at default and explicit prediction", () => {
    const geometry = createNativePhysicalGeometryQueries();
    const first = collider("first", 0);
    const second = collider("second", 0.2);
    const contacts = [
      geometry.contact(first, second, 0),
      geometry.contact(first, second, 0, 1e-9),
    ];
    for (const contact of contacts) {
      assert.ok(contact);
      assert.ok(Math.abs(contact.separation) < 1e-12);
      assert.equal(contact.source, "geometric");
      assert.equal(contact.impulse, null);
    }
  });

  it("preserves transformed witnesses and admits a positive gap only within prediction", () => {
    const geometry = createNativePhysicalGeometryQueries();
    const transform: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0.3, z: 0.1 },
      rotation: xTurn(17),
    };
    // The separately rounded components preserve the admitted tangency fixture.
    const quarterTurn = xTurn(90);
    const shapes: IAutoMoviePhysicalShape[] = [
      { ...SPHERE, transform },
      { ...SPHERE, kind: "capsule", halfLength: 0.2, transform },
      { ...SPHERE, kind: "box", halfExtents: { x: 0.1, y: 0.2, z: 0.3 }, transform },
    ];
    for (const shape of shapes) {
      const first = collider("first", 0, shape, quarterTurn);
      const second = collider("second", 0.2, shape, quarterTurn);
      const held = structuredClone({ first, second });
      const tangent = geometry.contact(first, second, 0);
      assert.ok(tangent, shape.kind);
      assert.ok(Math.abs(tangent.separation) < 1e-7, shape.kind);
      assert.equal(tangent.impulse, null);

      const beyond = collider("second", 0.2001, shape, quarterTurn);
      assert.equal(geometry.contact(first, beyond, 0), null);
      const gap = geometry.contact(first, beyond, 0, 0.001);
      assert.ok(gap, shape.kind);
      assert.ok(gap.separation > 0 && Math.abs(gap.separation - 0.0001) < 1e-7);
      assert.equal(gap.impulse, null);
      assert.deepEqual({ first, second }, held);
    }
  });

  it("refuses a negative prediction before reading either shape", () => {
    const geometry = createNativePhysicalGeometryQueries();
    const unread: Collider = {
      ...collider("first", 0),
      get shape(): never {
        throw new Error("Unexpected shape read");
      },
    };
    assert.throws(
      () => geometry.contact(unread, unread, 0, -1),
      /Invalid physical contact query time or prediction/,
    );
  });
});

describe("preparePhysicalGeometryContact", () => {
  it("reads an overridden owned method once and preserves receiver, poses and arity", () => {
    const geometry = createNativePhysicalGeometryQueries();
    const first = collider("first", 0);
    const second = collider("second", 0.2);
    const a = preparePhysicalGeometryShape(geometry, first);
    const b = preparePhysicalGeometryShape(geometry, second);
    const read = preparePhysicalGeometryContact(geometry, a, b);
    assert.ok(a.native && b.native);
    assert.ok(read(first.pose, second.pose, 0));

    const calls: {
      receiver: Queries;
      args: Parameters<Queries["contact"]>;
    }[] = [];
    let getters = 0;
    Object.defineProperty(geometry, "contact", {
      configurable: true,
      get: () => {
        ++getters;
        return function (
          this: Queries,
          ...args: Parameters<Queries["contact"]>
        ): null {
          calls.push({ receiver: this, args });
          return null;
        };
      },
    });
    const later = collider("second", 0.35);
    assert.equal(read(first.pose, second.pose, 1), null);
    assert.equal(read(first.pose, later.pose, 2, undefined), null);
    assert.equal(getters, 2);
    assert.equal(calls[0]?.receiver, geometry);
    assert.equal(calls[1]?.receiver, geometry);
    assert.deepEqual(calls.map(({ args }) => args), [
      [first, second, 1],
      [first, later, 2, undefined],
    ]);
  });

  it("uses a proxied provider's own method at query time without inspecting its getter during binding", () => {
    const native = createNativePhysicalGeometryQueries();
    let getters = 0;
    let receiver: Queries | undefined;
    const provider = new Proxy(native, {
      get(target, key, owner) {
        if (key !== "contact") return Reflect.get(target, key, owner);
        ++getters;
        return function (this: Queries): null {
          receiver = this;
          return null;
        };
      },
    });
    const first = collider("first", 0);
    const second = collider("second", 0.2);
    const a = preparePhysicalGeometryShape(provider, first);
    const b = preparePhysicalGeometryShape(provider, second);
    const read = preparePhysicalGeometryContact(provider, a, b);
    assert.equal(a.native, undefined);
    assert.equal(b.native, undefined);
    assert.equal(getters, 0);

    assert.equal(read(first.pose, second.pose, 1, 0.01), null);
    assert.equal(getters, 1);
    assert.equal(receiver, provider);
  });
});

const IDENTITY: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
const SPHERE: IAutoMoviePhysicalShapeSphere = {
  kind: "sphere",
  id: "surface",
  radius: 0.1,
  material: "solid",
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
};

function collider(
  body: string,
  x: number,
  shape: IAutoMoviePhysicalShape = SPHERE,
  rotation: IAutoMovieRigidTransform["rotation"] = IDENTITY,
): Collider {
  return { body, bone: "root", shape, pose: { position: { x, y: 0, z: 0 }, rotation } };
}

function xTurn(degrees: number): IAutoMovieRigidTransform["rotation"] {
  const half = (degrees * (Math.PI / 180)) / 2;
  return { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) };
}
