import type { IAutoMovieBuiltBoundary, IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingPlace } from "./openingPlace";

void test("places an opening by its boundary, its sorted spaces and their building", (): void => {
  const environment = {
    id: "site",
    buildings: [{ id: "house", space: "house-root" }],
    spaces: [
      { id: "house-root", parent: null },
      { id: "room", parent: "house-root" },
      { id: "hall", parent: "house-root" },
    ],
  } as unknown as IAutoMovieBuiltEnvironment;
  const boundary = { id: "partition", spaces: ["room", "hall"] } as unknown as IAutoMovieBuiltBoundary;
  assert.deepEqual(openingPlace(environment, boundary), {
    kind: "opening",
    building: "house",
    boundary: "partition",
    separates: ["hall", "room"],
  });
  assert.deepEqual(boundary.spaces, ["room", "hall"]);
});
