import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { HUMAN_LOFT_STATIONS_BODY_PITCH_MM } from "../../loft-sampling/loft-stations/HUMAN_LOFT_STATIONS_BODY_PITCH_MM";
import { humanConicLoftPhaseCount } from "./humanConicLoftPhaseCount";

describe("humanConicLoftPhaseCount", () => {
  test("spaces the phases one pitch apart round the girth, in whole eighths", () => {
    assert.equal(humanConicLoftPhaseCount({ pitch: 2 }, 200), 104);
    assert.equal(humanConicLoftPhaseCount({ pitch: 2 }, 208), 104);
    assert.equal(humanConicLoftPhaseCount({ pitch: 2 }, 209), 112);
    assert.equal(
      humanConicLoftPhaseCount({}, 100 * HUMAN_LOFT_STATIONS_BODY_PITCH_MM),
      8 * Math.ceil(100 / 8),
    );
  });

  test("never takes fewer than 48 phases", () => {
    assert.equal(humanConicLoftPhaseCount({ pitch: 2 }, 10), 48);
  });

  test("meets the finest of the family's phase step and its reliefs' column steps", () => {
    // 2 pi / 0.05 = 125.7, so 128.
    assert.equal(humanConicLoftPhaseCount({ pitch: 100, phase: 0.05 }, 10), 128);
    // A relief of 13 columns over 1 rad steps 0.1 rad: 62.8, so 64.
    const relief = { phases: { start: 0, end: 1 }, columns: 13 } as IAutoMovieLoftRelief;
    assert.equal(humanConicLoftPhaseCount({ pitch: 100, phase: 0.5, reliefs: [relief] }, 10), 64);
  });
});
