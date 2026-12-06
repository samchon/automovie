import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_UNITS } from "./LONG_GUN_UNITS";
import { boltLongGunLock } from "./boltLongGunLock";

type Gun = AutoMovieArchetype<AutoMovieArchetypeLongGun.Affordance, AutoMovieArchetypeLongGun.Dimension>;

function lay(d: Readonly<Partial<Record<AutoMovieArchetypeLongGun.Dimension, number>>>): Gun {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeLongGun.Affordance, AutoMovieArchetypeLongGun.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "lock",
      material: "steel",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeLongGun.Dimension>("long-gun", LONG_GUN_UNITS, undefined),
    });
  boltLongGunLock(builder, d);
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

// A 1.1 m gun with a 0.6 m barrel: the breech at 0.5 m; the bolt's tail a 90 mm stroke and a 30 mm body behind it.
const GUN: Gun = lay({ length: 1.1, barrel: 0.6 });

test("lays the bolt from its tail to the breech and the handle out to the left at the knob", (): void => {
  ends(GUN, "bolt", { x: 0, y: 0, z: 0.38 }, { x: 0, y: 0, z: 0.5 });
  assert.equal(rod(GUN, "bolt").radius, 0.009);
  ends(GUN, "bolt-handle", { x: 0, y: 0, z: 0.4 }, { x: -0.06, y: 0, z: 0.4 });
});

test("lifts the handle about the bore at the knob and draws it back a full stroke riding the lift", (): void => {
  const lift = GUN.affordance("bolt");
  assert.ok(vclose(lift.frame.translation, { x: 0, y: 0, z: 0.4 }, 1e-15));
  assert.equal(lift.travel, 70);
  assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(lift.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: -1 }, 1e-12));
  const slide = GUN.affordance("boltSlide");
  assert.ok(vclose(slide.frame.translation, { x: -0.06, y: 0, z: 0.4 }, 1e-15));
  assert.equal(slide.travel, 0.09);
  assert.equal(slide.rides, "bolt");
  assert.deepEqual(slide.parts, ["bolt", "bolt-handle"]);
});

test("opens the magazine well upward over the stroke's middle", (): void => {
  const well = GUN.affordance("magazine");
  assert.ok(vclose(well.frame.translation, { x: 0, y: 0.02, z: 0.455 }, 1e-15));
  assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(well.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 1, z: 0 }, 1e-12));
});
