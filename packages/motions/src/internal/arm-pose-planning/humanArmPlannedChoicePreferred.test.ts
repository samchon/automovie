import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { humanArmPlannedChoicePreferred } from "./humanArmPlannedChoicePreferred";

function family(axes: IAutoMovieHumanLimbGoal.IAxis[]): IAutoMovieHumanLimbGoal.IValueFamily {
  return {
    key: "grip",
    axes,
    choose: (): void => {},
    at: (): IAutoMovieHumanLimbGoal => ({
      point: { x: 0, y: 0, z: 0 },
      bend: { x: 0, y: 0, z: 0 },
    }),
  };
}

describe("humanArmPlannedChoicePreferred", () => {
  test("reads each family's axes at their preferred values in axis order", () => {
    assert.deepEqual(
      humanArmPlannedChoicePreferred([
        family([
          { from: 0.2, to: 0.8, resolution: 0.1, unit: "m" },
          { values: [90, 0], unit: "deg" },
        ]),
        family([]),
      ]),
      [[0.2, 90], []],
    );
  });
});
