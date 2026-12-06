import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import { aboutMassArchetype } from "./aboutMassArchetype";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
// A tiny unit-tensor body 1e200 m out along +X.
const FAR: AutoMovieArchetypeMass.IProperties = {
  mass: 1e-200,
  centerOfMass: { x: 1e200, y: 0, z: 0 },
  inertia: { xx: 1, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 },
};

test("normalizes a direction at any representable scale along a distant axis", (): void => {
  for (const scale of [Number.MIN_VALUE, 1, Number.MAX_VALUE])
    assert.ok(Math.abs(aboutMassArchetype(FAR, ORIGIN, { x: scale, y: 0, z: 0 }) - 1) <= 1e-12, `scale ${scale}`);
});

test("forms a small mass's distant-axis moment without overflowing its square", (): void => {
  // 1e-200 kg times (1e200 m)^2 is 1e200, plus its own unit moment.
  assert.ok(Math.abs(aboutMassArchetype(FAR, ORIGIN, { x: 0, y: 1, z: 0 }) / 1e200 - 1) <= 1e-12);
});

test("rounds a subnormal point mass's moment only at its final product", (): void => {
  const point: AutoMovieArchetypeMass.IProperties = {
    mass: Number.MIN_VALUE,
    centerOfMass: { x: 1.5, y: 0, z: 0 },
    inertia: { xx: 0, yy: 0, zz: 0, xy: 0, xz: 0, yz: 0 },
  };
  // MIN_VALUE times 2.25 m^2 rounds to 2 MIN_VALUE.
  assert.equal(aboutMassArchetype(point, ORIGIN, { x: 0, y: 1, z: 0 }), 2 * Number.MIN_VALUE);
});

test("reads the tensor about any scaled axis and adds m d^2 for an offset axis", (): void => {
  const body: AutoMovieArchetypeMass.IProperties = {
    mass: 2,
    centerOfMass: ORIGIN,
    inertia: { xx: 2, yy: 3, zz: 4, xy: 0, xz: 0, yz: 0 },
  };
  for (const z of [1, 5]) assert.equal(aboutMassArchetype(body, ORIGIN, { x: 0, y: 0, z }), 4);
  // The +Y line through (1, 0, 0) lies 1 m from the centre: 3 + 2 * 1^2.
  assert.equal(aboutMassArchetype(body, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), 5);
});

test("refuses a zero direction", (): void => {
  assert.throws(() => aboutMassArchetype(FAR, ORIGIN, ORIGIN));
});
