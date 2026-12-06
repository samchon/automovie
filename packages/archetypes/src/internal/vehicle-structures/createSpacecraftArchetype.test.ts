import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSpacecraftArchetype } from "./createSpacecraftArchetype";

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

describe("createSpacecraftArchetype", (): void => {
  const craft = createSpacecraftArchetype({}, 1);
  const { length, hatchWidth, hatchHeight, walkwayLength } = craft.dimensions;

  test("opens the boarding hatch in the rear bulkhead, hinged at its side", (): void => {
    assert.ok(length !== undefined && hatchWidth !== undefined && hatchHeight !== undefined, "the hull is drawn");
    const opening: IAutoMovieAffordance = craft.affordance("boardingOpening");
    near(opening.frame.translation.z, -length / 2);
    near(opening.width, hatchWidth);
    near(opening.height, hatchHeight);
    const hatch: IAutoMovieAffordance = craft.affordance("boardingHatch");
    near(hatch.frame.translation.z, -length / 2);
    near(hatch.frame.translation.y, hatchHeight / 2);
    assert.equal(hatch.travel, 90);
    assert.equal(craft.affordance("boardingHandle").rides, "boardingHatch");
  });

  test("floors the cabin from the rear bulkhead to the nose's shoulder, 30 percent of the length short of the nose", (): void => {
    assert.ok(length !== undefined && hatchWidth !== undefined, "the hull is drawn");
    const floor: IAutoMovieAffordance = craft.affordance("cabinFloor");
    near(floor.depth, 0.7 * length);
    near(floor.frame.translation.z, -0.15 * length);
    near(floor.width, hatchWidth);
    near(craft.affordance("boardingWalkway").depth, walkwayLength ?? Number.NaN);
  });
});
