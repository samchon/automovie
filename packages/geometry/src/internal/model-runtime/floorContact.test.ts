import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { primitiveForm } from "../model-form/primitiveForm";
import { identity, of } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion";
import { NoFloorContact } from "./NoFloorContact";
import { floorContact } from "./floorContact";

/** The axis runs along +X through the origin, so a point over it comes down towards +Z. */
const ABOUT: IAutoMovieTransform = identity();
const at = (y: number): IAutoMovieTransform => of({ x: 0, y, z: 0 }, identity().rotation);

test("a ball touches the floor under its centre at the turn that brings it down to its radius", (): void => {
  const contact = floorContact(at(2), [primitiveForm({ type: "sphere", radius: 1 })], ABOUT);
  // The centre comes down to one radius where the cosine is a half.
  const out = { x: 0, y: -0.5, z: Math.sqrt(3) / 2 };
  assert.ok(vclose(contact.translation, { x: 0, y: 2 + out.y, z: out.z }, 1e-12));
  assert.ok(vclose(rotateVector(contact.rotation, { x: 0, y: 1, z: 0 }), out, 1e-12));
  assert.ok(vclose(rotateVector(contact.rotation, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 }, 1e-12));
  assert.throws(() => floorContact(at(2), [primitiveForm({ type: "sphere", radius: 1 })], ABOUT, 59), NoFloorContact);
});

test("a capsule touches with its nearer end", (): void => {
  const { translation } = floorContact(at(3), [primitiveForm({ type: "capsule", radius: 0.5, height: 2 })], ABOUT);
  // Its lower end lies 2 m from the axis, so the cosine at the contact is a quarter.
  assert.ok(vclose(translation, { x: 0, y: 2 - 0.5 / 4, z: 0.5 * Math.sqrt(15 / 16) }, 1e-12));
});

test("a part under the floor answers with its lowest point and says so", (): void => {
  const forms = [primitiveForm({ type: "sphere", radius: 0.5 })];
  assert.throws(() => floorContact(at(0.25), forms, ABOUT), /under the floor/);
  const told: string[] = [];
  const contact = floorContact(at(0.25), forms, ABOUT, 360, (reason) => { told.push(reason); });
  assert.equal(told.length, 1);
  assert.ok(vclose(contact.translation, { x: 0, y: -0.25, z: 0 }, 1e-12));
  // A ball that rests on the floor touches it before any turn, and nothing is wrong.
  const resting = floorContact(at(0.5), forms, ABOUT);
  assert.ok(nclose(resting.translation.y, 0, 1e-12));
});
