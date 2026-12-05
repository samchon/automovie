import type {
  IAutoMovieEnvironmentModule,
  IAutoMovieEnvironmentRecipe,
} from "@automovie/interface";

import { assert, test } from "../../../../test/src/support/unit";
import { createEnvironment } from "../internal/environment-assembly/createEnvironment";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";

test("create delegates to createEnvironment", (): void => {
  const use: IAutoMovieEnvironmentModule =
    (): ReturnType<IAutoMovieEnvironmentModule> => ({});
  const recipe: IAutoMovieEnvironmentRecipe = {
    id: "yard",
    items: {
      first: { use, at: { type: "absolute", x: 2, y: 3, z: 4 } },
      second: { use, at: { type: "anchor", anchor: "first" } },
    },
  };
  assert.deepEqual(
    AutoMovieArchetypeEnvironment.create(recipe),
    createEnvironment(recipe),
  );
});
