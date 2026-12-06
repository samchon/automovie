import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { requireOpening } from "./requireOpening";

void test("returns the declared opening and refuses an undeclared one", (): void => {
  const environment = {
    id: "house",
    openings: [{ id: "front" }, { id: "back" }],
  } as unknown as IAutoMovieBuiltEnvironment;
  assert.equal(requireOpening(environment, "back"), environment.openings[1]);
  assert.throws(() => requireOpening(environment, "side"), /built environment "house" has no opening "side"/);
});
