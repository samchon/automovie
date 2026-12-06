import { AutoMovieEngineConstruction } from "@automovie/engine";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { ConstructionShapes } from "../../../../tooling/test-runner/src/support/engine/construction/ConstructionShapes";

/**
 * A part merged onto a cut's wall keeps its side in the cavity: outside the
 * body there is the cutter's own inside.
 *
 * Construction: a sphere of radius 0.015 m is cut from one of radius 0.04 m on
 * its equator, and a pellet of radius 0.008 m standing half in the cavity's
 * floor is merged onto the cutter's face along the circle where the two small
 * spheres meet.
 *
 * Scenarios:
 *
 * 1. No diagnostic is recorded.
 * 2. Every vertex the pellet owns stands in the cavity, inside the cutter's
 *    sphere, and its front pole is among them.
 * 3. Every vertex the cutter's face owns stands outside the pellet.
 */
export function test_engine_geometry_construction_join_merge_in_cut(): void {
  const cavity: { x: number; r: number } = { x: 0.04, r: 0.015 };
  const pellet: { x: number; r: number } = { x: 0.022, r: 0.008 };
  const distance: number = cavity.x - pellet.x;
  const along: number =
    (pellet.r ** 2 - cavity.r ** 2 + distance ** 2) / (2 * distance);
  const ring: number = Math.sqrt(pellet.r ** 2 - along ** 2);
  const ball: IAutoMovieConstructionNode = ConstructionShapes.ellipsoid(
    "ball",
    ConstructionShapes.DOWN,
    0.04,
    0.04,
    0.04,
  );
  const plane: number =
    (0.04 ** 2 - cavity.r ** 2 + cavity.x ** 2) / (2 * cavity.x);
  const mouth: number = Math.sqrt(0.04 ** 2 - plane ** 2);
  const cut: IAutoMovieConstructionNode = ConstructionShapes.join(
    "diff",
    "cavity.cut",
    ball,
    ConstructionShapes.ellipsoid(
      "cavity",
      {
        origin: { x: cavity.x, y: 0, z: 0 },
        u: { x: 1, y: 0, z: 0 },
        v: { x: 0, y: 1, z: 0 },
      },
      cavity.r,
      cavity.r,
      cavity.r,
    ),
    {
      partFace: "cavity",
      hostFace: "ball",
      part: { station: -mouth + 0.0005, phase: Math.PI },
      host: { station: -mouth + 0.0005, phase: 0.01 },
    },
    {
      part: { type: "chord", value: 0.001 },
      host: { type: "chord", value: 0.001 },
    },
    {
      type: "angle",
      centre: { x: plane, y: 0, z: 0 },
      normal: { x: 1, y: 0, z: 0 },
      reference: { x: 0, y: 0, z: 1 },
    },
  );
  const tree: IAutoMovieConstructionNode = ConstructionShapes.join(
    "merge",
    "pellet.merge",
    cut,
    ConstructionShapes.ellipsoid(
      "pellet",
      {
        origin: { x: pellet.x, y: 0, z: 0 },
        u: { x: 0, y: 1, z: 0 },
        v: { x: 0, y: 0, z: 1 },
      },
      pellet.r,
      pellet.r,
      pellet.r,
    ),
    {
      partFace: "pellet",
      hostFace: "cavity",
      part: { station: along, phase: 0 },
      host: { station: 0, phase: Math.atan2(ring, pellet.x + along - cavity.x) },
    },
    {
      part: { type: "chord", value: 0.0005 },
      host: { type: "chord", value: 0.0005 },
    },
    { type: "phase" },
  );
  const real: IAutoMovieConstructionRealization.IRealization =
    AutoMovieEngineConstruction.realize(
      { name: "made", root: tree },
      { chord: 1e-4 },
    );
  TestValidator.equals("diagnostics", real.diagnostics, []);

  const owned = (name: string): [number, number, number][] => {
    const owner: number = real.mesh.owners.indexOf(name);
    return Array.from(
      { length: real.mesh.positions.length / 3 },
      (_: unknown, v: number): number => v,
    )
      .filter((v: number): boolean => real.mesh.coordinates[3 * v] === owner)
      .map((v: number): [number, number, number] => [
        real.mesh.positions[3 * v]!,
        real.mesh.positions[3 * v + 1]!,
        real.mesh.positions[3 * v + 2]!,
      ]);
  };
  const past = (
    [x, y, z]: [number, number, number],
    sphere: { x: number; r: number },
  ): number => Math.hypot(x - sphere.x, y, z) - sphere.r;
  const kept: [number, number, number][] = owned("pellet");
  TestValidator.predicate(
    "the pellet stands in the cavity",
    kept.length > 0 &&
      kept.every(
        (p: [number, number, number]): boolean => past(p, cavity) < 1e-4,
      ),
  );
  TestValidator.predicate(
    "its front pole is kept",
    Math.max(...kept.map((p: [number, number, number]): number => p[0])) >
      pellet.x + 0.99 * pellet.r,
  );
  TestValidator.predicate(
    "the wall stands clear of the pellet",
    owned("cavity").every(
      (p: [number, number, number]): boolean => past(p, pellet) > -1e-4,
    ),
  );
}
