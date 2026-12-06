import {
  AutoMovieEngineProductionValidation,
  AutoMovieEngineSpace,
} from "@automovie/engine";
import {
  IAutoMoviePreparedSpace,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { hasViolation } from "../../../../tooling/test-runner/src/support/archetypes/hasViolation";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

function v(x: number, z: number, y: number = 0): IAutoMovieVector3 {
  return { x, y, z };
}

const floor: IAutoMovieSurface = {
  id: "floor",
  kind: "floor",
  polygon: [v(0, 0), v(10, 0), v(10, 10), v(0, 10)],
  anchor: { x: 0, y: 0, z: 0 },
  rampTo: null,
};
/** A table top an actor may not walk on (standable for objects only). */
const deck: IAutoMovieSurface = {
  id: "deck",
  kind: "platform",
  polygon: [v(2, 2), v(4, 2), v(4, 4), v(2, 4)],
  holes: [[v(3.25, 3.25), v(3.75, 3.25), v(3.75, 3.75), v(3.25, 3.75)]],
  anchor: { x: 2, y: 1, z: 2 },
  rampTo: null,
};
/** A ramp rising 1 → 3 from x=6 to x=10, constant across z. */
const ramp: IAutoMovieSurface = {
  id: "ramp",
  kind: "ramp",
  polygon: [v(6, 0), v(10, 0), v(10, 4), v(6, 4)],
  anchor: { x: 6, y: 1, z: 0 },
  rampTo: { x: 10, y: 3, z: 0 },
};
const tieA: IAutoMovieSurface = {
  id: "tieA",
  kind: "platform",
  polygon: [v(19, 19), v(21, 19), v(21, 21), v(19, 21)],
  anchor: { x: 19, y: 5, z: 19 },
  rampTo: null,
};
const tieB: IAutoMovieSurface = { ...tieA, id: "tieB" };

const space: IAutoMovieSpace = {
  id: "set",
  surfaces: [floor, deck, ramp, tieA, tieB],
  walkable: ["floor", "ramp", "tieA", "tieB"],
};

/**
 * Prepared space queries select the highest containing surface.
 *
 * Scenarios:
 *
 * 1. The floor is flat and the ramp rises from 1 to 3 over four metres.
 * 2. Void has no surface or walking height. A no-go deck blocks the floor
 *    beneath its solid region and its hole rim. Inside the hole, the floor wins.
 * 3. Equal-height surfaces retain authored order.
 * 4. A ramp with zero XZ span reads its anchor height.
 * 5. A symmetric bowtie holds no point and fails space validation.
 * 6. A prepared containment reader keeps the original ring after rebinding.
 * 7. A short lattice contributes zero for missing samples and fails validation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes height and walkability selection, a closed hole rim, ties, a degenerate ramp, and malformed footprint and lattice behavior.
 * @evidence contracts/development/testing.md#behavioral-verification Samples prepared height, surface and walkability readers over shared space geometry. Direct prepared surface readers cover degenerate height, crossing and rebound rings, and the short lattice. Space validation checks the malformed records with matching walkable IDs.
 * @evidence contracts/development/testing.md#independent-expectations The ramp rises 2 over 4 X units and has no Z slope. Deck height 1 exceeds floor 0, and the hole is open only within the square from 3.25 to 3.75. The bowtie's lobes cancel in signed area. The ten-metre ring contains (5,5) while the unit square excludes it, and the lattice stores 1 at the origin with no sample at the far corner.
 */
export function test_space_height_queries(): void {
  const prepared: IAutoMoviePreparedSpace =
    AutoMovieEngineSpace.prepareSpace(space);
  const surfaceAt: ReturnType<typeof AutoMovieEngineSpace.prepareSurfaceAt> =
    AutoMovieEngineSpace.prepareSurfaceAt(space, prepared);
  const heightAt: ReturnType<typeof AutoMovieEngineSpace.prepareHeightAt> =
    AutoMovieEngineSpace.prepareHeightAt(space, prepared);
  const isWalkable: ReturnType<typeof AutoMovieEngineSpace.prepareIsWalkable> =
    AutoMovieEngineSpace.prepareIsWalkable(space, prepared);

  TestValidator.predicate(
    "flat patch height",
    nclose(heightAt(1, 1) ?? NaN, 0),
  );
  TestValidator.equals("flat patch surface", surfaceAt(1, 1)?.id, "floor");
  TestValidator.equals("walkable on floor", isWalkable(1, 1), true);
  TestValidator.predicate(
    "the ramp wins above the floor and rises by half a metre per metre",
    surfaceAt(8, 2)?.id === "ramp" &&
      isWalkable(8, 2) &&
      nclose(heightAt(8, 2) ?? NaN, 2) &&
      nclose(heightAt(7, 1) ?? NaN, 1.5),
  );
  TestValidator.predicate(
    "ramp height is constant across z",
    nclose(heightAt(8, 0.5) ?? NaN, 2) && nclose(heightAt(8, 3.5) ?? NaN, 2),
  );
  TestValidator.predicate(
    "void supplies no surface or walking height",
    surfaceAt(50, 50) === null &&
      heightAt(50, 50) === null &&
      !isWalkable(50, 50),
  );
  TestValidator.predicate(
    "the no-go deck blocks the floor at solid points and on the hole rim",
    surfaceAt(3, 3)?.id === "deck" &&
      heightAt(3, 3) === null &&
      !isWalkable(3, 3) &&
      surfaceAt(3.25, 3.5)?.id === "deck" &&
      heightAt(3.25, 3.5) === null &&
      !isWalkable(3.25, 3.5),
  );
  TestValidator.predicate(
    "the deck opening exposes the walkable floor",
    surfaceAt(3.5, 3.5)?.id === "floor" &&
      nclose(heightAt(3.5, 3.5) ?? NaN, 0) &&
      isWalkable(3.5, 3.5),
  );
  TestValidator.equals("tie keeps earlier", surfaceAt(20, 20)?.id, "tieA");

  const degenerate: IAutoMovieSurface = {
    ...ramp,
    rampTo: { x: 6, y: 9, z: 0 },
  };
  const degenerateHeight: ReturnType<
    typeof AutoMovieEngineSpace.prepareSurfaceHeightAt
  > = AutoMovieEngineSpace.prepareSurfaceHeightAt(degenerate);
  TestValidator.predicate(
    "degenerate ramp axis reads flat",
    nclose(degenerateHeight(8, 2), 1),
  );

  const bowtie: IAutoMovieSurface = {
    ...floor,
    polygon: [v(0, 0), v(10, 10), v(10, 0), v(0, 10)],
  };
  const bowtieContains: ReturnType<
    typeof AutoMovieEngineSpace.prepareSurfaceContains
  > = AutoMovieEngineSpace.prepareSurfaceContains(bowtie);
  TestValidator.equals("the bowtie holds nothing", bowtieContains(5, 5), false);
  TestValidator.predicate(
    "validation refuses the crossing ring",
    hasViolation(
      AutoMovieEngineProductionValidation.validateSpace({
        space: { id: space.id, surfaces: [bowtie], walkable: [bowtie.id] },
      }),
      "type",
      ".surfaces[0].polygon",
    ),
  );

  const snapshot: IAutoMovieSurface = { ...floor };
  const originalContains: ReturnType<
    typeof AutoMovieEngineSpace.prepareSurfaceContains
  > = AutoMovieEngineSpace.prepareSurfaceContains(snapshot);
  snapshot.polygon = [v(0, 0), v(1, 0), v(1, 1), v(0, 1)];
  const reboundContains: ReturnType<
    typeof AutoMovieEngineSpace.prepareSurfaceContains
  > = AutoMovieEngineSpace.prepareSurfaceContains(snapshot);
  TestValidator.predicate(
    "the original and rebound rings retain distinct footprints",
    originalContains(5, 5) && !reboundContains(5, 5),
  );

  const short: IAutoMovieSurface = {
    id: "short",
    kind: "floor",
    polygon: floor.polygon,
    height: {
      kind: "heightfield",
      originX: 0,
      originZ: 0,
      spacingX: 5,
      spacingZ: 5,
      columns: 2,
      rows: 2,
      samples: [1],
    },
  };
  const shortHeight: ReturnType<
    typeof AutoMovieEngineSpace.prepareSurfaceHeightAt
  > = AutoMovieEngineSpace.prepareSurfaceHeightAt(short);
  TestValidator.predicate(
    "missing samples contribute zero and the stored sample survives",
    nclose(shortHeight(0, 0), 1, 0) && nclose(shortHeight(10, 10), 0, 0),
  );
  TestValidator.predicate(
    "validation refuses the short lattice",
    hasViolation(
      AutoMovieEngineProductionValidation.validateSpace({
        space: { id: space.id, surfaces: [short], walkable: [short.id] },
      }),
      "range",
      ".height.samples",
    ),
  );
}
