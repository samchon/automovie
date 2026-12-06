import type { IAutoMovieBuiltEnvironment, IAutoMovieOpeningPanelPlacement } from "@automovie/interface";

import { builtOpeningTestPartition } from "../../../../../tooling/test-runner/src/support/engine/builtOpeningTestPartition";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingPanelPlacements } from "./openingPanelPlacements";

void test("places each panel of the current state under its node", (): void => {
  const placements: IAutoMovieOpeningPanelPlacement[] = openingPanelPlacements(builtOpeningTestPartition(), "door");
  assert.deepEqual(
    placements.map(({ panel, element, node, position }) => [panel, element, node, position]),
    [
      ["outer", "door-leaf", "vestibule/door-leaf", { x: 1, y: 0, z: 0 }],
      ["inner", "door-fold", "vestibule/door-fold", { x: 2, y: 0, z: 0 }],
    ],
  );
  assert.deepEqual(placements[0]!.scale, { x: 1, y: 1, z: 1 });
});

void test("places the panels of a named state", (): void => {
  const placements: IAutoMovieOpeningPanelPlacement[] = openingPanelPlacements(builtOpeningTestPartition(), "door", "open");
  assert.ok(vclose(placements[1]!.position, { x: 1, y: 0, z: -1 }, 1e-12));
  // A half turn about +Y, whose quaternion sign the decomposition may choose either way.
  assert.ok(Math.abs(Math.abs(placements[1]!.rotation.y) - 1) < 1e-12);
});

void test("places nothing for a fixed opening and refuses an unknown state or element", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
  assert.deepEqual(openingPanelPlacements(environment, "oculus"), []);
  assert.throws(
    () => openingPanelPlacements(environment, "door", "ajar"),
    /opening "door" of built environment "vestibule" has no operating state "ajar"/,
  );
  const orphan: IAutoMovieBuiltEnvironment = {
    ...environment,
    elements: environment.elements.filter((element): boolean => element.id !== "shutter"),
  };
  assert.throws(() => openingPanelPlacements(orphan, "hatch"), /built environment "vestibule" has no element "shutter" for panel "slat"/);
});
