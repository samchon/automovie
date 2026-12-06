import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IAutoMovieArchetypeProps } from "../../core/IAutoMovieArchetypeProps";
import { createArchetypeBody } from "./createArchetypeBody";

const PROPERTIES: AutoMovieArchetypeMass.IProperties = {
  mass: 4,
  centerOfMass: { x: 0, y: 0.5, z: 0 },
  inertia: { xx: 1, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 },
};
const UNKNOWN: Pick<IAutoMovieArchetypeProps<string, string, null>, "friction" | "kineticFriction" | "restitution" | "drag" | "contact"> = {
  friction: null,
  kineticFriction: null,
  restitution: null,
  drag: null,
  contact: null,
};

test("has no body for a visual-only archetype", (): void => {
  assert.equal(createArchetypeBody({ ...UNKNOWN, properties: null }), null);
});

test("leaves every unknown coefficient out instead of inventing one", (): void => {
  assert.deepEqual(createArchetypeBody({ ...UNKNOWN, properties: PROPERTIES }), { mass: 4, centerOfMass: { x: 0, y: 0.5, z: 0 } });
});

test("carries each known coefficient in fresh records the body's owner may edit", (): void => {
  const drag = { coefficient: 0.47, area: 0.01 };
  const contact = { rolling: 0.02 };
  const body = createArchetypeBody({ properties: PROPERTIES, friction: 0.6, kineticFriction: 0.4, restitution: 0.3, drag, contact });
  assert.deepEqual(body, {
    mass: 4,
    centerOfMass: { x: 0, y: 0.5, z: 0 },
    friction: 0.6,
    kineticFriction: 0.4,
    restitution: 0.3,
    drag: { coefficient: 0.47, area: 0.01 },
    contact: { rolling: 0.02 },
  });
  assert.notEqual(body.centerOfMass, PROPERTIES.centerOfMass);
  assert.notEqual(body.drag, drag);
  assert.notEqual(body.contact, contact);
});
