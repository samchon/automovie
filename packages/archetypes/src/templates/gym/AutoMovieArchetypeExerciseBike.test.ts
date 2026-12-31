import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeExerciseBike } from "./AutoMovieArchetypeExerciseBike";

const { flywheel, saddleSlide, barSlide, ...bare } = GYM_INPUTS.bike;
const small = {
  saddleHeight: 0.6, handlebarHeight: 0.7, handlebarWidth: 0.36, saddleWidth: 0.2,
  crank: 0.12, bracket: 0.24, reach: 0.3, setback: 0.15, stance: 0.2, grip: 0.025,
  hand: 0.09, pedalWidth: 0.08, pedalDepth: 0.07, pedalThickness: 0.02,
  saddleDepth: 0.22, saddleThickness: 0.05, baseHeight: 0.05, tube: 0.02, crankRadius: 0.012,
  length: 0.95, width: 0.45, massKg: 24,
  flywheel: { diameter: 0.3, thickness: 0.03, ahead: 0.48, ratio: 6, mass: 7, stay: 0.012 },
} as const;

describe("AutoMovieArchetypeExerciseBike", (): void => {
  test("stands on its base with stated heights, grips, pedals, geared flywheel and slides", (): void => {
    const barePart = AutoMovieArchetypeExerciseBike.part(bare);
    const fullPart = AutoMovieArchetypeExerciseBike.part({ ...GYM_INPUTS.bike, pin: 0.015 });
    const smallPart = AutoMovieArchetypeExerciseBike.part(small);
    const fixture = openPartFixture({ bare: barePart, full: fullPart, small: smallPart });
    try {
      for (const [key, params, mass] of [
        ["bare", bare, 61],
        ["small", small, 24],
      ] as const) {
        assertNear(fixture.extent(key).min.y, 0, `${key} floor`);
        assertNear(fixture.weigh(key).mass, mass, `${key} mass`);
        assertNear(fixture.port(key, "seat").at[1], params.saddleHeight, `${key} saddle`);
        for (const [grip, sign] of [["leftGrip", 1], ["rightGrip", -1]] as const) {
          const at = fixture.port(key, grip).at;
          assertNear(at[1], params.handlebarHeight, `${key} ${grip} y`);
          assertNear(at[2], params.reach, `${key} ${grip} z`);
          assertNear(at[0], sign * (params.handlebarWidth - params.hand) / 2, `${key} ${grip} x`);
        }
        assertNear(fixture.port(key, "leftPedal").at[1], params.bracket + params.crank, `${key} left pedal`);
        assertNear(fixture.port(key, "rightPedal").at[1], params.bracket - params.crank, `${key} right pedal`);
      }

      const restSeat = fixture.port("full", "seat").at;
      const set = {
        saddleRise: saddleSlide.rise,
        saddleShift: -saddleSlide.shift,
        barRise: barSlide.rise,
        barShift: barSlide.shift,
      };
      assertNear(fixture.port("full", "seat", set).at[1], GYM_INPUTS.bike.saddleHeight + saddleSlide.rise, "raised saddle");
      assertNear(fixture.port("full", "seat", set).at[2], restSeat[2] - saddleSlide.shift, "saddle back");
      for (const grip of ["leftGrip", "rightGrip"] as const) {
        assertNear(fixture.port("full", grip, set).at[1], GYM_INPUTS.bike.handlebarHeight + barSlide.rise, `${grip} up`);
        assertNear(fixture.port("full", grip, set).at[2], GYM_INPUTS.bike.reach + barSlide.shift, `${grip} ahead`);
      }
      assert.deepEqual(fixture.port("full", "leftPedal", set).at, fixture.port("full", "leftPedal").at);
    } finally {
      fixture.close();
    }

    readPart(fullPart, (part) => {
      assertNear(part.follows("flywheel", "crank", 30), 30 * flywheel.ratio, "flywheel gear");
      assertNear(part.follows("leftSpindle", "crank", 30), -30, "left pedal counter-rotates");
      assertNear(part.follows("rightSpindle", "crank", 30), -30, "right pedal counter-rotates");
    });
    assertPartDualDetail({ full: fullPart, small: smallPart });
  });
});
