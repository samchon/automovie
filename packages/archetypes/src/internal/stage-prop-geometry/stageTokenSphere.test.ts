import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";
import { PROJECTILE_UNITS } from "./PROJECTILE_UNITS";
import type { StageTokenSphereKind } from "./StageTokenSphereKind";
import { stageTokenSphere } from "./stageTokenSphere";

function sphere(kind: StageTokenSphereKind, diameter: number, mass: number) {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeProjectile.Affordance, AutoMovieArchetypeProjectile.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: kind,
      material: "iron",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeProjectile.Dimension>("projectile", PROJECTILE_UNITS, undefined),
    });
  return stageTokenSphere(builder, { diameter, mass }, kind, undefined);
}

test("rests one sphere of the diameter on the ground and holds it at its centre", (): void => {
  const shot = sphere("roundShot", 0.12, 5.5);
  const part = shot.parts.find((candidate): boolean => candidate.id === "roundShot");
  if (part?.geometry.type !== "primitive" || part.geometry.shape.type !== "sphere" || part.transform === null) assert.fail("roundShot");
  assert.equal(part.geometry.shape.radius, 0.06);
  assert.deepEqual(part.transform.translation, { x: 0, y: 0.06, z: 0 });
  const body = shot.affordance("body");
  assert.deepEqual(body.frame.translation, { x: 0, y: 0.06, z: 0 });
  assert.equal(body.aperture, 0.12);
  assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(body.frame.rotation, { x: 0, y: 1, z: 0 }), { x: -1, y: 0, z: 0 }, 1e-12));
  assert.equal(shot.properties.mass, 5.5);
});

test("pinches a ball, closes one hand on a grenade or stone and takes a round shot in both", (): void => {
  const grips: Record<StageTokenSphereKind, string> = { ball: "precision", grenade: "power", stone: "power", roundShot: "two-hand" };
  for (const kind of ["ball", "grenade", "stone", "roundShot"] satisfies ("ball" | "grenade" | "stone" | "roundShot")[]) assert.equal(sphere(kind, 0.05, 1).affordance("body").grip, grips[kind], kind);
});
