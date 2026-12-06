import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";
import { buildFieldGun } from "./buildFieldGun";
import { CANNON_UNITS } from "./CANNON_UNITS";

const INCH: number = 0.0254;
const FOOT: number = 12 * INCH;

type Gun = AutoMovieArchetype<AutoMovieArchetypeCannon.Affordance, AutoMovieArchetypeCannon.Dimension>;

function build(recoil: number, mass: number): Gun {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeCannon.Affordance, AutoMovieArchetypeCannon.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "fieldGun",
      material: "composite",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCannon.Dimension>("cannon", CANNON_UNITS, undefined),
    });
  buildFieldGun(builder, recoil);
  return builder.build(mass);
}

const GUN: Gun = build(1.5, 800);

test("gives the parts read shares of the weight that make up the whole", (): void => {
  const sum: number = Object.values(GUN.masses).reduce((total: number, part: number): number => total + part, 0);
  assert.ok(Math.abs(sum - 800) <= 1e-9);
  for (const [id, mass] of Object.entries(GUN.masses)) assert.ok(mass >= 0, id);
});

test("stands the carriage on its wheels: the axle a wheel's radius up, the trunnions 43.1 in up and 0.5 in behind it", (): void => {
  const axle = GUN.affordance("axle").frame.translation;
  const elevation = GUN.affordance("elevation");
  assert.ok(Math.abs(axle.y - GUN.affordance("recoil").frame.translation.y) <= 1e-15);
  assert.ok(Math.abs(elevation.frame.translation.y - 43.1 * INCH) <= 1e-12);
  assert.ok(Math.abs(elevation.frame.translation.z + 0.5 * INCH) <= 1e-12);
  assert.equal(elevation.travel, 12);
  assert.equal(elevation.reverse, 8);
});

test("puts the muzzle's face the tube's trunnion-to-face length ahead of the trunnions, on their axis", (): void => {
  const muzzle = GUN.affordance("muzzle").frame.translation;
  const trunnions = GUN.affordance("elevation").frame.translation;
  assert.ok(muzzle.y === trunnions.y && muzzle.z > trunnions.z);
});

test("runs the carriage back by the given recoil and draws the lanyard 12 ft behind the primer", (): void => {
  assert.equal(GUN.affordance("recoil").travel, 1.5);
  assert.equal(build(1.83, 800).affordance("recoil").travel, 1.83);
  const primer = GUN.affordance("primer").frame.translation;
  const lanyard = GUN.affordance("lanyard").frame.translation;
  assert.ok(Math.abs(primer.z - lanyard.z - 12 * FOOT) <= 1e-9);
  assert.equal(lanyard.y, primer.y);
});
