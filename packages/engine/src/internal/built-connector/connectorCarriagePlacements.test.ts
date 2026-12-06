import type { IAutoMovieBuiltEnvironment, IAutoMovieConnectorCarriagePlacement } from "@automovie/interface";

import { builtConnectorOperationTestRuns } from "../../../../../tooling/test-runner/src/support/engine/builtConnectorOperationTestRuns";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { connectorCarriagePlacements } from "./connectorCarriagePlacements";

const summary = (placements: IAutoMovieConnectorCarriagePlacement[]): [string, string, string, number, number, string | null][] =>
  placements.map((placement): [string, string, string, number, number, string | null] => [
    placement.carriage,
    placement.element,
    placement.node,
    placement.position.x,
    placement.position.y,
    placement.serves,
  ]);

void test("places each carriage of the current state and names the stop it serves", (): void => {
  assert.deepEqual(summary(connectorCarriagePlacements(builtConnectorOperationTestRuns(), "lift")), [
    ["car", "car", "runs/car", 0, 0.5, "level-0"],
    ["counterweight", "counterweight", "runs/counterweight", 1.2, 6.5, null],
  ]);
});

void test("places the carriages of a named state", (): void => {
  const placements: IAutoMovieConnectorCarriagePlacement[] = connectorCarriagePlacements(builtConnectorOperationTestRuns(), "lift", "at-level-1");
  assert.deepEqual(summary(placements), [
    ["car", "car", "runs/car", 0, 3.5, "level-1"],
    ["counterweight", "counterweight", "runs/counterweight", 1.2, 3.5, null],
  ]);
  assert.deepEqual(placements[0]!.scale, { x: 1, y: 1, z: 1 });
});

void test("places nothing for a static connector and refuses an unknown state or element", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtConnectorOperationTestRuns();
  assert.deepEqual(connectorCarriagePlacements(environment, "stair"), []);
  assert.throws(
    () => connectorCarriagePlacements(environment, "lift", "parked"),
    /connector "lift" of built environment "runs" has no operating state "parked"/,
  );
  const orphan: IAutoMovieBuiltEnvironment = {
    ...environment,
    connectors: environment.connectors.map((connector) =>
      connector.id === "escalator"
        ? { ...connector, operation: { ...connector.operation!, carriages: [{ ...connector.operation!.carriages[0]!, element: "ghost" }] } }
        : connector,
    ),
  };
  assert.throws(() => connectorCarriagePlacements(orphan, "escalator", "stopped"), /built environment "runs" has no element "ghost" for carriage "steps"/);
});
