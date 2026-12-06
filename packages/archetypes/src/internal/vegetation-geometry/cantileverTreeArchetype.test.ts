import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cantileverTreeArchetype } from "./cantileverTreeArchetype";

test("bears the load whose root bending stress 32 F x / (π d³) equals the modulus of rupture", (): void => {
  const [rupture, diameter, distance] = [60e6, 0.1, 1.5];
  const load: number = cantileverTreeArchetype(rupture, diameter, distance);
  const stress: number = (32 * load * distance) / (Math.PI * diameter ** 3);
  assert.ok(Math.abs(stress - rupture) <= rupture * 4 * Number.EPSILON, `${stress}`);
});

test("halves the load at twice the reach and multiplies it eightfold for twice the diameter", (): void => {
  const base: number = cantileverTreeArchetype(40e6, 0.08, 1);
  assert.ok(Math.abs(cantileverTreeArchetype(40e6, 0.08, 2) - base / 2) <= base * 4 * Number.EPSILON);
  assert.ok(Math.abs(cantileverTreeArchetype(40e6, 0.16, 1) - base * 8) <= base * 32 * Number.EPSILON);
});
