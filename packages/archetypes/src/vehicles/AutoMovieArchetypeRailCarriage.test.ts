import { assert, test } from "../../../../test/src/support/unit";
import { createRailCarriageArchetype } from "../internal/road-vehicle-geometry/createRailCarriageArchetype";
import { AutoMovieArchetypeRailCarriage } from "./AutoMovieArchetypeRailCarriage";

test("create delegates to createRailCarriageArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeRailCarriage.create({ id: "shuttle" }, 7),
    createRailCarriageArchetype({ id: "shuttle" }, 7),
  );
});
