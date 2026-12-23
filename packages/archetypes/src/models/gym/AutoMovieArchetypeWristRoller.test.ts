import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeWristRoller } from "./AutoMovieArchetypeWristRoller";

const location = { file: "src/models/gym/AutoMovieArchetypeWristRoller.test.ts", line: 10, column: 18 };
const roller = GYM_INPUTS.wristRoller;

describe("AutoMovieArchetypeWristRoller", (): void => {
  test("hangs the clip at the strap's end under a bar with a grip at either end", (): void => {
    const { model, reader, affordance, site } = prepareArchetype(AutoMovieArchetypeWristRoller.create({ location, ...roller }));
    assertNear(archetypeExtent(reader, "x").size, roller.length, "length");
    assertNear(site("leftGrip").x, (roller.length - roller.hand) / 2, "left");
    assertNear(site("rightGrip").x, -(roller.length - roller.hand) / 2, "right");
    assertNear(affordance("leftGrip").aperture!, roller.diameter, "aperture");
    assertNear(site("load").y, -roller.strap - roller.clip, "load");
    assertNear(model.properties!.mass, roller.mass, "mass");
  });

  test("raises the load by the arc the bar turns", (): void => {
    const { affordance, site } = prepareArchetype(AutoMovieArchetypeWristRoller.create({ location, ...roller }));
    const rest = site("load").y;
    for (const turn of [90, 360, 720])
      assertNear(site("load", { turn: [turn] }).y - rest, roller.core / 2 * turn * Math.PI / 180, `${turn} degrees`);
    const whole = affordance("turn").travel!;
    assertNear(site("load", { turn: [whole] }).y, -roller.core - roller.clip, "wound up");
  });

  test("refuses hands that leave no room for the strap and a strap shorter than the bar is thick", (): void => {
    assertArchetypeRefused(AutoMovieArchetypeWristRoller.create({ location, ...roller, hand: 0.2 }), /between the two hands/);
    assertArchetypeRefused(AutoMovieArchetypeWristRoller.create({ location, ...roller, strap: 0.01 }), /under the bar/);
  });
});
