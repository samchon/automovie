import type { IAutoMovieBuiltEnvironment, IAutoMovieOpeningSweep } from "@automovie/interface";

import { builtOpeningTestPartition } from "../../../../../tooling/test-runner/src/support/engine/builtOpeningTestPartition";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingSweepEnvelope } from "./openingSweepEnvelope";

const near = (sweep: IAutoMovieOpeningSweep, min: [number, number, number], max: [number, number, number]): boolean =>
  vclose(sweep.min, { x: min[0], y: min[1], z: min[2] }, 1e-12) && vclose(sweep.max, { x: max[0], y: max[1], z: max[2] }, 1e-12);

void test("bounds each panel over its whole travel from its resting frame", (): void => {
  const door: IAutoMovieOpeningSweep[] = openingSweepEnvelope(builtOpeningTestPartition(), "door");
  assert.deepEqual(
    door.map(({ panel, element }): string[] => [panel, element]),
    [
      ["outer", "door-leaf"],
      ["inner", "door-fold"],
    ],
  );
  assert.ok(near(door[0]!, [1, 0, -1], [2, 2.1, 0]));
  assert.ok(near(door[1]!, [2, 0, -1], [3, 2.1, 0]));
  const [slat] = openingSweepEnvelope(builtOpeningTestPartition(), "hatch");
  assert.ok(near(slat!, [6, 0, 0], [7, 2, 0]));
});

void test("sweeps nothing for a fixed opening and refuses a travel that misses its rest", (): void => {
  const environment: IAutoMovieBuiltEnvironment = builtOpeningTestPartition();
  assert.deepEqual(openingSweepEnvelope(environment, "oculus"), []);
  const lifted: IAutoMovieBuiltEnvironment = {
    ...environment,
    openings: environment.openings.map((opening) =>
      opening.id === "hatch"
        ? {
            ...opening,
            operation: {
              ...opening.operation!,
              panels: opening.operation!.panels.map((panel) => ({ ...panel, motion: { ...panel.motion, min: 0.5 } })),
            },
          }
        : opening,
    ),
  };
  assert.throws(() => openingSweepEnvelope(lifted, "hatch"), /panel "slat" of built environment "vestibule" travels \[0.5, 1\]/);
});
