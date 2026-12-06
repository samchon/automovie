import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";
import { CANNON_UNITS } from "./CANNON_UNITS";
import { navalCannonPieces } from "./navalCannonPieces";

type Gun = AutoMovieArchetype<AutoMovieArchetypeCannon.Affordance, AutoMovieArchetypeCannon.Dimension>;

function lay(d: Readonly<Partial<Record<AutoMovieArchetypeCannon.Dimension, number>>>): Gun {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeCannon.Affordance, AutoMovieArchetypeCannon.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "cannon",
      material: "iron",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCannon.Dimension>("cannon", CANNON_UNITS, undefined),
    });
  navalCannonPieces(builder, d);
  return builder.build(100);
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

function out(gun: Gun, id: AutoMovieArchetypeCannon.Affordance): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(gun.affordance(id).frame.rotation, { x: 0, y: 1, z: 0 });
}

// A 2 m tube of 0.1 m bore, so a 0.1 m outer radius; fore trucks 0.4 m, hind 0.36 m: the deck at the taller's radius, the axis 0.6 m above it.
const GUN: Gun = lay({ length: 2, bore: 0.1, frontWheelDiameter: 0.4, wheelDiameter: 0.36 });

test("stands each truck on the floor at its own radius, at the ends of the trucks' wheelbase", (): void => {
  for (const [side, sign] of [["left", 1], ["right", -1]] satisfies ["left" | "right", number][]) {
    ends(GUN, `truck-fore-${side}`, { x: sign * 0.45, y: 0.2, z: 0.63 }, { x: sign * 0.5, y: 0.2, z: 0.63 });
    ends(GUN, `truck-hind-${side}`, { x: sign * 0.45, y: 0.18, z: -0.63 }, { x: sign * 0.5, y: 0.18, z: -0.63 });
    assert.equal(rod(GUN, `truck-fore-${side}`).radius, 0.2);
    assert.equal(rod(GUN, `truck-hind-${side}`).radius, 0.18);
  }
});

test("lays the tube on the axis with its trunnions a tenth of its length behind the middle", (): void => {
  ends(GUN, "tube", { x: 0, y: 0.8, z: -1 }, { x: 0, y: 0.8, z: 1 });
  assert.equal(rod(GUN, "tube").radius, 0.1);
  const elevation = GUN.affordance("elevation");
  assert.ok(vclose(elevation.frame.translation, { x: 0, y: 0.8, z: -0.2 }, 1e-12));
  assert.equal(elevation.travel, 10);
  assert.equal(elevation.reverse, 5);
  assert.ok(vclose(out(GUN, "elevation"), { x: -1, y: 0, z: 0 }, 1e-12));
});

test("opens the muzzle along the bore and the vent upward a twentieth of the length from the breech", (): void => {
  assert.ok(vclose(GUN.affordance("muzzle").frame.translation, { x: 0, y: 0.8, z: 1 }, 1e-12));
  assert.ok(vclose(out(GUN, "muzzle"), { x: 0, y: 0, z: 1 }, 1e-12));
  assert.ok(vclose(GUN.affordance("vent").frame.translation, { x: 0, y: 0.9, z: -0.9 }, 1e-12));
  assert.ok(vclose(out(GUN, "vent"), { x: 0, y: 1, z: 0 }, 1e-12));
  assert.equal(GUN.affordance("vent").rides, "elevation");
});

test("raises the deck on whichever trucks are taller", (): void => {
  const reversed: Gun = lay({ length: 2, bore: 0.1, frontWheelDiameter: 0.36, wheelDiameter: 0.4 });
  assert.ok(Math.abs(reversed.affordance("elevation").frame.translation.y - 0.8) <= 1e-12);
});
