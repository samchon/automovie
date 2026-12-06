import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
} from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { requireBuiltSpace } from "./requireBuiltSpace";

function environment(spaces: IAutoMovieBuiltSpace[]): IAutoMovieBuiltEnvironment {
  return {
    version: 1,
    id: "house",
    units: "meter",
    buildings: [],
    models: [],
    modelReferences: [],
    elements: [],
    spaces,
    boundaries: [],
    openings: [],
    connectors: [],
    surfaces: [],
    walkable: [],
  };
}

test("returns the first space declared under the id", () => {
  const first: IAutoMovieBuiltSpace = { id: "hall", kind: "hall", parent: null, cells: [] };
  const second: IAutoMovieBuiltSpace = { id: "hall", kind: "room", parent: null, cells: [] };
  assert.equal(requireBuiltSpace(environment([first, second]), "hall"), first);
});

test("throws naming the environment and the missing id", () => {
  assert.throws(() => requireBuiltSpace(environment([]), "attic"), {
    message: 'built environment "house" has no logical space "attic"',
  });
});
