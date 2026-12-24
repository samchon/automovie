import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { expect, test } from "vitest";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { SceneArchetype } from "../package/SceneArchetype";
import { SceneBuild } from "./SceneBuild";
import { prepareBaseballImpact } from "./sportImpact";

test("the two-handed swing meets the pitched ball and loads as far behind it as it carries through, with both grips above the barrel", () => {
  const compiler = new AutoMovieCompiler();
  try {
    // Not the size a baseball has when nobody states it.
    const placed = SceneBuild.object("ball", "createSphericalBall", "baseball", 0, 0, 0, 0, { diameter: 0.0747 });
    const { pitch, pitchAirTime, hit } = prepareBaseballImpact(placed, compiler);
    const { target, windup, follow } = hit;
    if (
      target.type !== "offset" ||
      target.of.type !== "aimed" ||
      target.of.toward.type !== "world" ||
      target.of.roll.type !== "world" ||
      windup.target?.type !== "world"
    )
      throw new Error("Expected an aimed strike and a fixed barrel mark");
    const { rotation } = target.of.roll.transform;
    const normal = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
    const handle = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
    const ball = SceneArchetype.model(placed, undefined, compiler);
    const radius = ball.dimensions.diameter! / 2;
    const { x, y, z } = pitch.release.position;
    const flight = compiler.motion.physics.ballistic({
      from: { x, y: y + radius, z },
      velocity: pitch.velocity,
      time: pitchAirTime,
    });
    if (!flight.success) throw new Error("Expected the pitch to fly");
    const centre = flight.value.position;
    const aim = AutoMovieGeometryVector3.subtract(target.of.toward.transform.position, centre);
    expect(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(aim, normal))).toBeLessThan(1e-12);
    expect(AutoMovieGeometryVector3.dot(aim, normal)).toBeGreaterThan(0);
    const impact = AutoMovieGeometryVector3.addScaled(centre, normal, -radius);
    const loaded = AutoMovieGeometryVector3.addScaled(windup.target.transform.position, normal, follow);
    expect(AutoMovieGeometryVector3.distance(loaded, impact)).toBeLessThan(1e-12);
    expect(target.transform.position.y).toBe(-radius);

    const bat = ArchetypeRegistry.build("createBaseballBat", { diameter: 0.065, handleDiameter: 0.024 }, undefined, compiler);
    const barrel = bat.affordance("strike").frame.translation;
    for (const site of ["primaryGrip", "supportGrip"]) {
      const grip = bat.affordance(site).frame.translation;
      expect((barrel.y - grip.y) * handle.y).toBeGreaterThan(0);
    }
  } finally {
    compiler.close();
  }
});
