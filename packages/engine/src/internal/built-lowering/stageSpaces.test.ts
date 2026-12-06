import type { IAutoMovieBuiltEnvironment, IAutoMovieSurface } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { stageSpaces } from "./stageSpaces";

const S1 = { id: "s1" } as IAutoMovieSurface;
const S2 = { id: "s2" } as IAutoMovieSurface;
const S3 = { id: "s3" } as IAutoMovieSurface;

void test("stages each space with its surfaces and walkable ids under the environment id", (): void => {
  const environment = {
    id: "house",
    spaces: [{ id: "a" }, { id: "b" }],
    surfaces: [
      { space: "b", surface: S1 },
      { space: "a", surface: S2 },
      { space: "ghost", surface: S3 },
    ],
    walkable: ["s1", "s3", "none"],
  } as unknown as IAutoMovieBuiltEnvironment;
  assert.deepEqual(stageSpaces(environment), [
    { id: "house/a", surfaces: [S2], walkable: [] },
    { id: "house/b", surfaces: [S1], walkable: ["s1"] },
  ]);
});
