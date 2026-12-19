import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { AutoMovieCoreArchitecture } from "../../architecture/AutoMovieCoreArchitecture";
import { builtConnectorTestLevels } from "../test/architecture/builtConnectorTestLevels";

void test("refuses a stated slope a billionth of a radian off its route", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtConnectorTestLevels();
  // The ramp's route rises at a quarter turn's half, which it states.
  environment.connectors[2]!.slope = Math.PI / 4 + 1e-9;
  const result = AutoMovieCoreArchitecture.validateBuiltEnvironment({
    environment,
  });
  assert.ok(!result.success);
  assert.deepEqual(
    result.errors.map(({ path }) => path),
    ["$input.connectors[2].slope"],
  );
});
