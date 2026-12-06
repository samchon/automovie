import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_UNITS } from "./LONG_GUN_UNITS";
import { leverLongGunLock } from "./leverLongGunLock";

type Gun = AutoMovieArchetype<AutoMovieArchetypeLongGun.Affordance, AutoMovieArchetypeLongGun.Dimension>;

function lay(d: Readonly<Partial<Record<AutoMovieArchetypeLongGun.Dimension, number>>>): Gun {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeLongGun.Affordance, AutoMovieArchetypeLongGun.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "lock",
      material: "steel",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeLongGun.Dimension>("long-gun", LONG_GUN_UNITS, undefined),
    });
  leverLongGunLock(builder, d);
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

// A 1.0 m gun, a 0.5 m barrel and a 0.33 m pull: the lever's pivot 30 mm ahead of the trigger, 40 mm under the bore.
const GUN: Gun = lay({ length: 1, barrel: 0.5, lengthOfPull: 0.33 });

test("hangs the lever loop from its pivot ahead of the pull and the hammer before the breech", (): void => {
  ends(GUN, "lever", { x: 0, y: -0.04, z: 0.36 }, { x: 0, y: -0.08, z: 0.25 });
  ends(GUN, "hammer", { x: 0, y: 0.02, z: 0.44 }, { x: 0, y: 0.05, z: 0.45 });
  assert.equal(rod(GUN, "lever").radius, 0.005);
});

test("swings the lever about the cross axis and drives the hammer to full cock at the lever's full swing", (): void => {
  const lever = GUN.affordance("lever");
  const hammer = GUN.affordance("hammer");
  assert.ok(vclose(lever.frame.translation, { x: 0, y: -0.04, z: 0.36 }, 1e-15));
  assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(lever.frame.rotation, { x: 0, y: 1, z: 0 }), { x: -1, y: 0, z: 0 }, 1e-12));
  assert.equal(lever.travel, 60);
  assert.equal(hammer.travel, 40);
  assert.ok(hammer.follows !== undefined && hammer.follows.type === "ratio" && hammer.follows.id === "lever");
  assert.ok(Math.abs(hammer.follows.ratio * (lever.travel ?? 0) - (hammer.travel ?? 0)) <= 1e-12);
});

test("places the lever by the pull and the hammer by the breech independently", (): void => {
  const longer: Gun = lay({ length: 1.2, barrel: 0.5, lengthOfPull: 0.36 });
  assert.ok(Math.abs(longer.affordance("lever").frame.translation.z - 0.39) <= 1e-12);
  assert.ok(Math.abs(longer.affordance("hammer").frame.translation.z - 0.64) <= 1e-12);
});
