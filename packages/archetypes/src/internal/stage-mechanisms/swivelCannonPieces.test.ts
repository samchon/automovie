import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";
import { CANNON_UNITS } from "./CANNON_UNITS";
import { swivelCannonPieces } from "./swivelCannonPieces";

type Gun = AutoMovieArchetype<AutoMovieArchetypeCannon.Affordance, AutoMovieArchetypeCannon.Dimension>;

function lay(d: Readonly<Partial<Record<AutoMovieArchetypeCannon.Dimension, number>>>): Gun {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeCannon.Affordance, AutoMovieArchetypeCannon.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "cannon",
      material: "iron",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCannon.Dimension>("cannon", CANNON_UNITS, undefined),
    });
  swivelCannonPieces(builder, d);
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

// A 1 m tube of 40 mm bore, so a 40 mm outer radius, on a 0.15 m pin with 0.12 m arms: the axis 0.27 m up.
const GUN: Gun = lay({ length: 1, bore: 0.04 });

test("stands the pin in its socket and spreads the yoke's arms to the tube's axis", (): void => {
  ends(GUN, "pin", { x: 0, y: 0, z: 0 }, { x: 0, y: 0.15, z: 0 });
  ends(GUN, "yoke-left", { x: 0, y: 0.15, z: 0 }, { x: 0.06, y: 0.27, z: 0 });
  ends(GUN, "yoke-right", { x: 0, y: 0.15, z: 0 }, { x: -0.06, y: 0.27, z: 0 });
  ends(GUN, "tube", { x: 0, y: 0.27, z: -0.5 }, { x: 0, y: 0.27, z: 0.5 });
  ends(GUN, "tiller", { x: 0, y: 0.27, z: -0.5 }, { x: 0, y: 0.27, z: -0.9 });
  assert.equal(rod(GUN, "pin").radius, 0.02);
});

test("pans the pin about the vertical half a turn each way and tilts the tube riding the pan", (): void => {
  const traverse = GUN.affordance("traverse");
  assert.ok(vclose(out(GUN, "traverse"), { x: 0, y: 1, z: 0 }, 1e-12));
  assert.equal(traverse.travel, 180);
  assert.equal(traverse.reverse, 180);
  const elevation = GUN.affordance("elevation");
  assert.ok(vclose(elevation.frame.translation, { x: 0, y: 0.27, z: 0 }, 1e-12));
  assert.equal(elevation.rides, "traverse");
  assert.equal(elevation.travel, 30);
  assert.deepEqual(elevation.parts, ["tube", "tiller"]);
});

test("takes the tiller at its middle and opens the muzzle and vent on the tube", (): void => {
  const tiller = GUN.affordance("tiller");
  assert.ok(vclose(tiller.frame.translation, { x: 0, y: 0.27, z: -0.7 }, 1e-12));
  assert.equal(tiller.length, 0.4);
  assert.ok(Math.abs((tiller.aperture ?? 0) - (2 * 0.04) / 3) <= 1e-15);
  assert.ok(vclose(GUN.affordance("muzzle").frame.translation, { x: 0, y: 0.27, z: 0.5 }, 1e-12));
  assert.ok(vclose(GUN.affordance("vent").frame.translation, { x: 0, y: 0.31, z: -0.45 }, 1e-12));
});
