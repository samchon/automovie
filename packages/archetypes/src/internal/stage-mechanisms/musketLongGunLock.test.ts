import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_UNITS } from "./LONG_GUN_UNITS";
import { musketLongGunLock } from "./musketLongGunLock";

type Gun = AutoMovieArchetype<AutoMovieArchetypeLongGun.Affordance, AutoMovieArchetypeLongGun.Dimension>;

function lay(d: Readonly<Partial<Record<AutoMovieArchetypeLongGun.Dimension, number>>>): Gun {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeLongGun.Affordance, AutoMovieArchetypeLongGun.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "lock",
      material: "steel",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeLongGun.Dimension>("long-gun", LONG_GUN_UNITS, undefined),
    });
  musketLongGunLock(builder, d);
  return builder.build(1);
}

/** A rod part's radius and its two ends, from its centre, turn and height. */
function rod(gun: Gun, id: string): { radius: number; from: IAutoMovieVector3; to: IAutoMovieVector3 } {
  const part: IAutoMovieModelPart | undefined = gun.parts.find((candidate: IAutoMovieModelPart): boolean => candidate.id === id);
  assert.ok(part !== undefined && part.transform !== null, id);
  const geometry = part.geometry;
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "cylinder", id);
  const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(part.transform.rotation, { x: 0, y: geometry.shape.height / 2, z: 0 });
  return {
    radius: geometry.shape.radius,
    from: AutoMovieEngineVector3.subtract(part.transform.translation, half),
    to: AutoMovieEngineVector3.add(part.transform.translation, half),
  };
}

/** Compares a rod's ends either way round. */
function ends(gun: Gun, id: string, a: IAutoMovieVector3, b: IAutoMovieVector3): void {
  const { from, to } = rod(gun, id);
  assert.ok((vclose(from, a, 1e-12) && vclose(to, b, 1e-12)) || (vclose(from, b, 1e-12) && vclose(to, a, 1e-12)), id);
}

// A 1.5 m musket with a 1.1 m barrel: the breech at 0.4 m, the front pipe 100 mm behind the muzzle.
const GUN: Gun = lay({ length: 1.5, barrel: 1.1 });

test("lays the ramrod the barrel's length under the bore, its head at the muzzle", (): void => {
  ends(GUN, "ramrod", { x: 0, y: -0.022, z: 0.4 }, { x: 0, y: -0.022, z: 1.5 });
  assert.equal(rod(GUN, "ramrod").radius, 0.0055);
});

test("spaces four pipes evenly from the front pipe back toward the breech", (): void => {
  const step: number = (1.4 - 0.4) / 4;
  for (let k: number = 0; k < 4; k++) {
    const { from, to } = rod(GUN, `pipe-${k + 1}`);
    assert.ok(Math.abs((from.z + to.z) / 2 - (1.4 - k * step)) <= 1e-12, `pipe ${k + 1}`);
    assert.ok(Math.abs(Math.abs(to.z - from.z) - 0.02) <= 1e-12);
  }
});

test("draws the rod until its tail clears the front pipe's mouth", (): void => {
  const ramrod = GUN.affordance("ramrod");
  const pipe = GUN.affordance("pipe");
  assert.ok(Math.abs(pipe.frame.translation.z - 1.41) <= 1e-12);
  assert.ok(Math.abs(0.4 + (ramrod.travel ?? 0) - pipe.frame.translation.z) <= 1e-12);
});

test("seats the bayonet over the muzzle and approaches it 120 mm ahead on the bore's line", (): void => {
  const seat = GUN.affordance("bayonet");
  const entry = GUN.affordance("bayonetEntry");
  assert.ok(vclose(seat.frame.translation, { x: 0, y: 0, z: 1.5 }, 1e-15));
  assert.ok(vclose(entry.frame.translation, { x: 0, y: 0, z: 1.62 }, 1e-12));
  assert.deepEqual(entry.frame.rotation, seat.frame.rotation);
});

test("lays the flintlock's pan, frizzen and cock at the breech", (): void => {
  for (const id of ["pan", "frizzen", "cock"]) assert.ok(GUN.parts.some((part: IAutoMovieModelPart): boolean => part.id === id), id);
});
