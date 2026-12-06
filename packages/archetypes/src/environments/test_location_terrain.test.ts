import {
  AutoMovieEngineGeometry,
  AutoMovieEnginePopulationRuntime,
  AutoMovieEngineSpace,
  AutoMovieEngineWorld,
} from "@automovie/engine";
import type {
  IAutoMovieEnvironment,
  IAutoMovieSpace,
  IAutoMovieTessellation,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Verify rolling terrain's actual triangle error and named grade refusals.
 *
 * Scenarios:
 *
 * 1. Different seeds vary rolling relief. The same seed reproduces its rule, while
 *    samples stay inside the authored amplitude about the world datum.
 * 2. The actual interior triangle heights agree with world and stage heights
 *    within the authored mesh error. A compact tree instance stands on this
 *    same rolling land when a slot is regenerated.
 * 3. Incompatible pad levels and a path whose required rise exceeds its limit name
 *    the authored grade sources in their refusals.
 * 4. A two-metre track can meet a pond rim. The same centerline with a three-metre
 *    corridor would overlap water and refuses that width.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Compares triangle interior heights with staged and world queries and checks seeded instance placement. Exercises seed changes, overlapping pads, excessive grade and two corridor widths near a pond.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the public environment producer, compares actual triangle interiors with independent scene and world query paths, and performs one real compact slot regeneration.
 * @evidence contracts/development/testing.md#independent-expectations The chosen relief's mean is 3 m and amplitude is 1 m. The authored error ceiling is 0.015 m. Triangle barycenters come from actual render topology. The refusal sites are literal overlapping squares, a two-metre rise over five metres and a pond rim one metre beside the path's centerline.
 */
export function test_location_terrain(): void {
  function build(seed: number): IAutoMovieEnvironment {
    return AutoMovieArchetypeEnvironment.create({
      id: "relief",
      seed,
      items: {
        land: {
          at: { x: -4, y: 3, z: -3 },
          use: AutoMovieArchetypeEnvironment.terrain({
            size: { width: 12, depth: 10 },
            relief: { kind: "rolling", amplitude: 1, wavelength: 7 },
            meshTolerance: 0.015,
            trees: {
              grove: {
                center: { x: 5, z: 5 },
                radius: 1.2,
                count: 16,
                scale: 0.2,
              },
            },
          }),
        },
      },
    });
  }
  const environment: IAutoMovieEnvironment = build(1);
  const space: IAutoMovieSpace = environment.stage.space!;
  const ground: IAutoMovieSpace["surfaces"][number] = space.surfaces[0]!;
  const mesh: IAutoMovieTessellation =
    AutoMovieEngineGeometry.tessellateSurface(ground)!;
  const prepared: ReturnType<typeof AutoMovieEngineSpace.prepareSpace> =
    AutoMovieEngineSpace.prepareSpace(space);
  const heightAt = AutoMovieEngineSpace.prepareHeightAt(space, prepared);
  const groundHeight = AutoMovieEngineWorld.prepareGroundHeight(
    environment.runtime.world.surfaces,
  );
  let minimum: number = Infinity;
  let maximum: number = -Infinity;
  let error: number = 0;
  let agrees: boolean = true;
  for (let face: number = 0; face < mesh.indices.length; face += 3) {
    const a: number = mesh.indices[face]! * 3;
    const b: number = mesh.indices[face + 1]! * 3;
    const c: number = mesh.indices[face + 2]! * 3;
    const x: number =
      (mesh.positions[a]! + mesh.positions[b]! + mesh.positions[c]!) / 3;
    const y: number =
      (mesh.positions[a + 1]! +
        mesh.positions[b + 1]! +
        mesh.positions[c + 1]!) /
      3;
    const z: number =
      (mesh.positions[a + 2]! +
        mesh.positions[b + 2]! +
        mesh.positions[c + 2]!) /
      3;
    const scene: number | null = heightAt(x, z);
    const world: number | null = groundHeight({ x, z });
    if (scene === null || world === null) {
      agrees = false;
      continue;
    }
    agrees = agrees && nclose(world, scene, 1e-12);
    minimum = Math.min(minimum, scene);
    maximum = Math.max(maximum, scene);
    error = Math.max(error, Math.abs(y - scene));
  }
  TestValidator.predicate(
    "one seeded height source bounds the real triangle interiors",
    agrees &&
      minimum >= 2 &&
      maximum <= 4 &&
      maximum - minimum > 1 &&
      error > 1e-8 &&
      error <= 0.015 &&
      JSON.stringify(ground.height) ===
        JSON.stringify(build(1).stage.space!.surfaces[0]!.height) &&
      JSON.stringify(ground.height) !==
        JSON.stringify(build(2).stage.space!.surfaces[0]!.height),
  );
  const compiled: ReturnType<
    typeof AutoMovieEnginePopulationRuntime.materializeCompiledInstanceSetInventory
  > = AutoMovieEnginePopulationRuntime.materializeCompiledInstanceSetInventory({
    world: environment.runtime.world,
  });
  const point: IAutoMovieVector3 =
    AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
      compiled["relief/land/trees/grove"]!,
    )(7).position;
  TestValidator.predicate(
    "a regenerated tree is on the rolled support in the authored disk",
    Math.hypot(point.x - 1, point.z - 2) <= 1.2 &&
      Math.abs(point.y - 3) > 1e-4 &&
      nclose(
        point.y,
        heightAt(
          point.x,
          point.z,
        )!,
        1e-12,
      ),
  );
  TestValidator.predicate(
    "hard level and slope conflicts name their sources",
    throwsError(
      (): IAutoMovieEnvironment =>
        AutoMovieArchetypeEnvironment.create({
          id: "conflict",
          items: {
            land: {
              use: AutoMovieArchetypeEnvironment.terrain({
                size: { width: 10, depth: 10 },
                pads: {
                  west: {
                    outline: [
                      { x: 1, z: 1 },
                      { x: 4, z: 1 },
                      { x: 4, z: 4 },
                      { x: 1, z: 4 },
                    ],
                    height: 1,
                  },
                  east: {
                    outline: [
                      { x: 3, z: 2 },
                      { x: 7, z: 2 },
                      { x: 7, z: 5 },
                      { x: 3, z: 5 },
                    ],
                    height: 2,
                  },
                },
              }),
            },
          },
        }),
      ["pads/west", "pads/east", "overlap"],
    ) &&
      throwsError(
        (): IAutoMovieEnvironment =>
          AutoMovieArchetypeEnvironment.create({
            id: "conflict",
            items: {
              land: {
                use: AutoMovieArchetypeEnvironment.terrain({
                  size: { width: 10, depth: 10 },
                  paths: {
                    hill: {
                      points: [
                        { type: "local", x: 1, z: 3 },
                        { type: "anchor", anchor: "door" },
                      ],
                      width: 1,
                      maxSlope: 0.1,
                    },
                  },
                }),
              },
              door: { at: { x: 6, y: 2, z: 3 }, use: () => ({}) },
            },
          }),
        ["paths/hill", "requires slope"],
      ),
  );
  function shoreTrail(width: number): IAutoMovieEnvironment {
    return AutoMovieArchetypeEnvironment.create({
      id: "shore",
      items: {
        land: {
          use: AutoMovieArchetypeEnvironment.terrain({
            size: { width: 12, depth: 10 },
            water: {
              pond: {
                outline: [
                  { x: 5, z: 5 },
                  { x: 8, z: 5 },
                  { x: 8, z: 8 },
                  { x: 5, z: 8 },
                ],
                height: 0,
              },
            },
            paths: {
              trail: {
                points: [
                  { x: 2, z: 4 },
                  { x: 10, z: 4 },
                ],
                width,
              },
            },
          }),
        },
      },
    });
  }
  TestValidator.predicate(
    "a route can meet a shoreline rim but cannot claim width across the pond",
    shoreTrail(2).runtime.world.routes[0]?.allowedFormationWidth === 2 &&
      throwsError(
        (): IAutoMovieEnvironment => shoreTrail(3),
        ["paths/trail", "3 m width", "parcel land"],
      ),
  );
}
