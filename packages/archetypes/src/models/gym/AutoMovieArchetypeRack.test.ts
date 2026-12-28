import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeRack } from "./AutoMovieArchetypeRack";

const { mass: rackMass, ...rackRest } = GYM_INPUTS.rack;
const rack = { ...rackRest, massKg: rackMass } as const;

describe("AutoMovieArchetypeRack", (): void => {
  test("rests the bar across hooks at the selected pin height and supports safety arms", (): void => {
    const parts = {
      pin12: AutoMovieArchetypeRack.part({ ...rack, pin: 12, barDiameter: 0.028 }),
      pin0: AutoMovieArchetypeRack.part({ ...rack, pin: 0, barDiameter: 0.028 }),
      pin28: AutoMovieArchetypeRack.part({ ...rack, pin: 28, barDiameter: 0.028 }),
      safety: AutoMovieArchetypeRack.part({
        ...rack,
        height: 1.5,
        lowest: 0.4,
        pitch: 0.05,
        pins: 20,
        pin: 7,
        barDiameter: 0.05,
        safety: { height: 0.6, reach: 0.55, thickness: 0.04 },
      }),
    };
    const fixture = openPartFixture(parts);
    try {
      assertNear(fixture.extent("pin12").min.y, 0, "floor");
      assertNear(fixture.extent("pin12").max.y, rack.height, "height");
      assertNear(fixture.port("pin0", "rest").at[1], 1.0, "pin 0");
      assertNear(fixture.port("pin12", "rest").at[1], 1.3, "pin 12");
      assertNear(fixture.port("pin28", "rest").at[1], 1.7, "pin 28");
      assertNear(fixture.port("safety", "rest").at[1], 0.4 + 0.05 * 7, "custom pin 7");
      assertNear(fixture.port("safety", "safety").at[1], 0.6, "safety arms");
      assertNear(
        fixture.port("safety", "rest", { pin: 0.2 }).at[1],
        0.4 + 0.05 * 7 + 0.2,
        "pin slider raises rest",
      );
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ pin12: parts.pin12, safety: parts.safety });
  });
});
