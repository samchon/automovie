import type { IAutoMovieBuildingObservationCensus } from "@automovie/interface";

import { canonicalRectangularBuilding } from "../../../../../tooling/test-runner/src/support/engine/canonicalRectangularBuilding";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentBuildingCensus } from "./environmentBuildingCensus";

void test("gathers a building's faces, corners, entrances, spaces and connectors", (): void => {
  const census: IAutoMovieBuildingObservationCensus[] = environmentBuildingCensus(canonicalRectangularBuilding());
  assert.equal(census.length, 1);
  const house: IAutoMovieBuildingObservationCensus = census[0]!;
  assert.equal(house.building, "house");
  assert.deepEqual(
    house.facades.map(({ boundary }): string => boundary),
    ["wall-east", "wall-north", "wall-south", "wall-west"],
  );
  assert.deepEqual(
    house.roofs.map(({ boundary }): string => boundary),
    ["roof-top"],
  );
  assert.deepEqual(
    house.undersides.map(({ boundary }): string => boundary),
    ["floor-slab"],
  );
  assert.deepEqual(
    house.corners.map(({ id }): string => id),
    ["wall-east+wall-north", "wall-east+wall-south", "wall-north+wall-west", "wall-south+wall-west"],
  );
  assert.deepEqual(house.entrances, ["door-main"]);
  assert.deepEqual(house.spaces, ["hall"]);
  assert.deepEqual(house.connectors, []);
});
