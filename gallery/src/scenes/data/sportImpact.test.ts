import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { expect, test } from "vitest";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { prepareBaseballImpact } from "./sportImpact";

test("the two-handed swing loads behind the plate with both grips above the barrel", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const { target, windup, follow } = prepareBaseballImpact(compiler).hit;
    if (
      target.type !== "offset" ||
      target.of.type !== "aimed" ||
      target.of.roll.type !== "world" ||
      windup.target?.type !== "world"
    )
      throw new Error("Expected an aimed strike and a fixed barrel mark");
    const { rotation } = target.of.roll.transform;
    const normal = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
    const handle = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
    const ball = ArchetypeRegistry.build("createSphericalBall", { kind: "baseball" }, undefined, compiler);
    const radius = ball.dimensions.diameter! / 2;
    const plate = { x: 0.24, y: 1.05, z: 0.63 };
    const impact = AutoMovieGeometryVector3.addScaled(plate, normal, -radius);
    const loaded = AutoMovieGeometryVector3.addScaled(windup.target.transform.position, normal, follow);
    expect(AutoMovieGeometryVector3.distance(loaded, impact)).toBeLessThan(1e-12);
    expect(target.transform.position.y).toBe(-radius);

    const bat = ArchetypeRegistry.build("createBaseballBat", { diameter: 0.065, handleDiameter: 0.024 }, undefined, compiler);
    const barrel = bat.affordance("strike").frame.translation;
    for (const site of ["primaryGrip", "supportGrip"]) {
      const grip = bat.affordance(site).frame.translation;
      const height = impact.y + (barrel.y - grip.y) * handle.y;
      // Carry the hands near the 1.26 m address through this waist-high pitch.
      expect(height).toBeGreaterThan(1.16);
      expect(height).toBeLessThan(1.36);
    }
  } finally {
    compiler.close();
  }
});
