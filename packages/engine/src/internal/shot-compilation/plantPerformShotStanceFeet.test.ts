import type {
  IAutoMovieMotion,
  IAutoMoviePlantPerformShotStanceFeet,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { plantPerformShotStanceFeet } from "./plantPerformShotStanceFeet";

// Only the eligibility gate is exercised: none of these actors reaches the
// pose sampler, so the skeleton reader must never be asked.
const props = (
  motions: Record<string, object>,
  previous: object | null,
  nodes: string[],
): IAutoMoviePlantPerformShotStanceFeet.IProps =>
  ({
    staged: {
      scene: {
        nodes: nodes.map((id) => ({
          id,
          transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        })),
      },
    },
    motions: motions as Record<string, IAutoMovieMotion>,
    previous,
    skeleton: (): never => {
      throw new Error("an ineligible actor reads no skeleton");
    },
    jointAxes: undefined,
    restFrames: undefined,
  }) as unknown as IAutoMoviePlantPerformShotStanceFeet.IProps;

describe("plantPerformShotStanceFeet", (): void => {
  test("a motion with neither a gait cycle nor opening plants is not planted", (): void => {
    assert.deepEqual(plantPerformShotStanceFeet(props({ ada: { gaitCycle: null } }, null, ["ada"])), []);
    assert.deepEqual(plantPerformShotStanceFeet(props({ ada: {} }, { actors: [] }, ["ada"])), []);
  });

  test("opening plants of another actor do not make this one eligible", (): void => {
    const previous = { actors: [{ node: "bo", footPlants: [] }] };
    assert.deepEqual(plantPerformShotStanceFeet(props({ ada: { gaitCycle: null } }, previous, ["ada"])), []);
  });

  test("a gait-bearing motion without a staged node is skipped", (): void => {
    assert.deepEqual(plantPerformShotStanceFeet(props({ ada: { gaitCycle: { period: 1 } } }, null, [])), []);
  });

  test("without an admission no support scope is prepared, so no motions plant nothing", (): void => {
    assert.deepEqual(plantPerformShotStanceFeet(props({}, null, ["ada"])), []);
  });
});
