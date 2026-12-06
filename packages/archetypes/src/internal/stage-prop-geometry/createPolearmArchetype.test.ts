import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createPolearmArchetype } from "./createPolearmArchetype";

test("brings a lance's tip to the Pattern 1894's overall 2.76 m whatever head it draws", (): void => {
  for (const seed of [0, 1, 2, 3]) assert.ok(Math.abs(createPolearmArchetype({ kind: "lance" }, seed).affordance("tip").frame.translation.y - 2.76) <= 1e-15, `${seed}`);
});

test("gives the head its read mass and the shaft the rest", (): void => {
  for (const kind of ["spear", "lance"] satisfies ("spear" | "lance")[])
    for (const seed of [1, 2]) {
      const polearm = createPolearmArchetype({ kind }, seed);
      const { headMass, mass } = polearm.dimensions;
      assert.ok(headMass !== undefined && mass !== undefined);
      assert.ok(Math.abs((polearm.masses.head ?? Number.NaN) - headMass) <= 1e-12 * mass, `${kind} ${seed}`);
      assert.ok(Math.abs((polearm.masses.shaft ?? Number.NaN) - (mass - headMass)) <= 1e-12 * mass, `${kind} ${seed}`);
    }
});

test("ends a staff's tip at its shaft's length with no head", (): void => {
  const staff = createPolearmArchetype({ kind: "staff" }, 4);
  const length: number | undefined = staff.dimensions.length;
  assert.ok(length !== undefined);
  assert.equal(staff.parts.some((part): boolean => part.id === "head"), false);
  assert.deepEqual(staff.affordance("tip").frame.translation, { x: 0, y: length, z: 0 });
  assert.equal(staff.affordances.some((affordance): boolean => affordance.id === "grip"), false);
});

test("stands a spear's head on the shaft's top, the tip at the head's end", (): void => {
  const spear = createPolearmArchetype({ kind: "spear" }, 5);
  const { length, headLength } = spear.dimensions;
  assert.ok(length !== undefined && headLength !== undefined);
  assert.ok(Math.abs(spear.affordance("tip").frame.translation.y - (length + headLength)) <= 1e-15);
});
