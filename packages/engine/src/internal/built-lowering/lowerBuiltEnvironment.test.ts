import type { IAutoMovieBuiltEnvironment, IAutoMovieSubjectContribution } from "@automovie/interface";

import { builtConnectorOperationTestRuns } from "../../../../../tooling/test-runner/src/support/engine/builtConnectorOperationTestRuns";
import { canonicalRectangularBuilding } from "../../../../../tooling/test-runner/src/support/engine/canonicalRectangularBuilding";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { lowerBuiltEnvironment } from "./lowerBuiltEnvironment";

void test("lowers every modelled element to a set piece at its world placement", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtConnectorOperationTestRuns();
  const lowered: IAutoMovieSubjectContribution = lowerBuiltEnvironment(environment);
  assert.deepEqual(
    lowered.set!.map(({ node, model, position }) => [node, model, position.x + 0, position.y + 0, position.z + 0]),
    [
      ["runs/shaft", "box", 0, 0, 0],
      ["runs/car", "box", 0, 0.5, 0],
      ["runs/counterweight", "box", 1.2, 6.5, 0],
      ["runs/band", "box", 6, 0, -6],
      ["runs/gate-drum", "box", 2, 0, 2],
      ["runs/gate-wing", "box", 2, 0, 2],
    ],
  );
  assert.equal(lowered.models, environment.models);
  assert.deepEqual(lowered.builtEnvironments, [environment]);
  assert.deepEqual(
    lowered.spaces!.map(({ id }): string => id),
    ["runs/whole", "runs/level-0", "runs/level-1", "runs/level-2", "runs/lobby", "runs/plant"],
  );
  assert.equal("instanceSets" in lowered, false);
});

void test("refuses an invalid environment at its first violation", (): void => {
  const record: IAutoMovieBuiltEnvironment = canonicalRectangularBuilding();
  assert.throws(
    () => lowerBuiltEnvironment({ ...record, buildings: [{ ...record.buildings[0]!, space: "ghost" }] }),
    /built environment "hall-house" is invalid at /,
  );
});
