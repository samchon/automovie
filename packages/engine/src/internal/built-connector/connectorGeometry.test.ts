import type { IAutoMovieBuiltEnvironment, IAutoMovieConnectorGeometry } from "@automovie/interface";

import { builtConnectorOperationTestRuns } from "../../../../../tooling/test-runner/src/support/engine/builtConnectorOperationTestRuns";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { connectorGeometry } from "./connectorGeometry";

void test("measures a straight flight's rise, run, length and slope", (): void => {
  const geometry: IAutoMovieConnectorGeometry = connectorGeometry(builtConnectorOperationTestRuns(), "stair");
  assert.equal(geometry.rise, 3);
  assert.equal(geometry.run, 4);
  assert.equal(geometry.length, 5);
  assert.equal(geometry.slope, Math.atan2(3, 4));
  assert.deepEqual(geometry.stations, [
    { position: { x: -4, y: 0, z: 0 }, rotation: null, at: 0 },
    { position: { x: -4, y: 3, z: 4 }, rotation: null, at: 1 },
  ]);
  assert.deepEqual(geometry.landings, []);
});

void test("places stations and landings by arc length along a bent route", (): void => {
  const geometry: IAutoMovieConnectorGeometry = connectorGeometry(builtConnectorOperationTestRuns(), "chute");
  assert.equal(geometry.rise, -6);
  assert.equal(geometry.run, 0);
  assert.equal(geometry.slope, Math.PI / 2);
  assert.deepEqual(
    geometry.stations.map(({ at }): number => at),
    [0, 1 / 3, 1],
  );
  assert.deepEqual(geometry.landings, [{ space: "level-1", at: 0.5, position: { x: -6, y: 3, z: 0 } }]);
});

void test("refuses a route with no length", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtConnectorOperationTestRuns();
  const point = environment.connectors[4]!.route[0]!;
  environment.connectors[4] = { ...environment.connectors[4]!, route: [point, point] };
  assert.throws(() => connectorGeometry(environment, "stair"), /connector "stair" of built environment "runs" has no measurable route/);
});
