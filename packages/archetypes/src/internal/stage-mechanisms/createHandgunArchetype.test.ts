import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHandgunArchetype } from "./createHandgunArchetype";

const FRAMES = ["fullSize", "compact", "revolver", "flintlock"] satisfies ("fullSize" | "compact" | "revolver" | "flintlock")[];

function total(masses: Readonly<Record<string, number>>): number {
  return Object.values(masses).reduce((sum: number, mass: number): number => sum + mass, 0);
}

test("weighs the gun at its drawn mass, and loaded at that plus its frame's rounds", (): void => {
  for (const frame of FRAMES) {
    const empty = createHandgunArchetype({ frame }, 1);
    const loaded = createHandgunArchetype({ frame, loaded: true }, 1);
    const mass: number | undefined = empty.dimensions.mass;
    assert.ok(mass !== undefined, frame);
    assert.ok(Math.abs(total(empty.masses) - mass) <= 1e-9, frame);
    assert.ok(total(loaded.masses) >= total(empty.masses), frame);
  }
  // A full G17's 945 g less its empty 708 g.
  const glock = createHandgunArchetype({ frame: "fullSize" }, 1);
  assert.ok(Math.abs(total(createHandgunArchetype({ frame: "fullSize", loaded: true }, 1).masses) - total(glock.masses) - 0.237) <= 1e-9);
});

test("derives a flintlock's sight line along its barrel and a revolver's past its cylinder", (): void => {
  for (const seed of [0, 3]) {
    const flintlock = createHandgunArchetype({ frame: "flintlock" }, seed);
    assert.equal(flintlock.dimensions.sightRadius, flintlock.dimensions.barrel);
  }
  const revolver = createHandgunArchetype({ frame: "revolver" }, 2);
  const { sightRadius, barrel } = revolver.dimensions;
  assert.ok(sightRadius !== undefined && barrel !== undefined);
  assert.ok(sightRadius >= barrel);
});

test("runs a self-loader's slide over its whole length with the muzzle at its front", (): void => {
  for (const frame of ["fullSize", "compact"] satisfies ("fullSize" | "compact")[]) {
    const gun = createHandgunArchetype({ frame }, 4);
    const length: number | undefined = gun.dimensions.length;
    assert.ok(length !== undefined);
    assert.ok(Math.abs(gun.affordance("muzzle").frame.translation.z - (length - 0.02)) <= 1e-12, frame);
    assert.equal(gun.affordance("slide").travel !== undefined, true);
  }
});
