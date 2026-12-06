import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";
import { CANNON_UNITS } from "./CANNON_UNITS";
import { mortarCannonPieces } from "./mortarCannonPieces";

type Gun = AutoMovieArchetype<AutoMovieArchetypeCannon.Affordance, AutoMovieArchetypeCannon.Dimension>;

function lay(d: Readonly<Partial<Record<AutoMovieArchetypeCannon.Dimension, number>>>): Gun {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeCannon.Affordance, AutoMovieArchetypeCannon.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "cannon",
      material: "iron",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCannon.Dimension>("cannon", CANNON_UNITS, undefined),
    });
  mortarCannonPieces(builder, d);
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

// A 0.5 m wide bed is 0.2 m high and pivots its tube 0.2 m above it; a 0.6 m tube of 0.2 m bore at 45 degrees.
const GUN: Gun = lay({ length: 0.6, bore: 0.2, bedWidth: 0.5, bedLength: 0.8 });
const HALF: number = 0.3 * Math.SQRT1_2;

test("fixes the tube at 45 degrees about its middle over the bed", (): void => {
  ends(GUN, "tube", { x: 0, y: 0.4 - HALF, z: -HALF }, { x: 0, y: 0.4 + HALF, z: HALF });
  assert.equal(rod(GUN, "tube").radius, 0.2);
  const bed: IAutoMovieModelPart | undefined = GUN.parts.find((part: IAutoMovieModelPart): boolean => part.id === "bed");
  assert.ok(bed !== undefined && bed.transform !== null && bed.geometry.type === "primitive" && bed.geometry.shape.type === "box");
  assert.deepEqual([bed.geometry.shape.width, bed.geometry.shape.height, bed.geometry.shape.depth], [0.5, 0.2, 0.8]);
  assert.ok(vclose(bed.transform.translation, { x: 0, y: 0.1, z: 0 }, 1e-15));
});

test("points the muzzle along the bore and the vent square to it", (): void => {
  assert.ok(vclose(GUN.affordance("muzzle").frame.translation, { x: 0, y: 0.4 + HALF, z: HALF }, 1e-12));
  const along: IAutoMovieVector3 = { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 };
  assert.ok(vclose(out(GUN, "muzzle"), along, 1e-12));
  assert.ok(Math.abs(AutoMovieEngineVector3.dot(out(GUN, "vent"), along)) <= 1e-12);
  // The vent sits a twentieth of the length up the bore from the breech.
  assert.ok(vclose(GUN.affordance("vent").frame.translation, { x: 0, y: 0.4 - HALF + 0.03 * Math.SQRT1_2, z: -HALF + 0.03 * Math.SQRT1_2 }, 1e-12));
});
