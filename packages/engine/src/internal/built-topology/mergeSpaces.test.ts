import type { IAutoMovieSpace, IAutoMovieSurface } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { mergeSpaces } from "./mergeSpaces";

void test("concatenates surfaces and walkable ids in space order under the new id", (): void => {
  const floor = { id: "floor" } as IAutoMovieSurface;
  const stair = { id: "stair" } as IAutoMovieSurface;
  const landing = { id: "landing" } as IAutoMovieSurface;
  assert.deepEqual(
    mergeSpaces("house", [
      { id: "ground", surfaces: [floor, stair], walkable: ["floor"] },
      { id: "upper", surfaces: [landing], walkable: ["landing", "stair"] },
    ] as IAutoMovieSpace[]),
    { id: "house", surfaces: [floor, stair, landing], walkable: ["floor", "landing", "stair"] },
  );
  assert.deepEqual(mergeSpaces("empty", []), { id: "empty", surfaces: [], walkable: [] });
});
