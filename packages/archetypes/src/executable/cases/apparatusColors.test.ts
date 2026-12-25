import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeLegPress } from "../../models/gym/AutoMovieArchetypeLegPress";
import { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { AutoMovieArchetypeTrapBar } from "../../models/gym/AutoMovieArchetypeTrapBar";
import { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { AutoMovieArchetypeKendoMen } from "../../models/sport/equipment/AutoMovieArchetypeKendoMen";
import { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";

const OWN = "#010203";

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

const painted = ({ parts, lines = [] }: IAutoMovieModelDeclaration<string, string>): Set<string | undefined> =>
  new Set([...parts, ...lines].map(({ color }) => color));

describe("colors of sport and gym apparatus", () => {
  // One for each way in which a creator hands the colors on to what draws its parts.
  const made: Readonly<Record<string, IAutoMovieModelDeclaration<string, string>>> = {
    balanceBeam: AutoMovieArchetypeBalanceBeam.create({ ...GYM_INPUTS.balanceBeam, colors: all(AutoMovieArchetypeBalanceBeam.COLORS) }),
    bowlingPin: AutoMovieArchetypeBowlingPin.create({ colors: all(AutoMovieArchetypeBowlingPin.COLORS) }, 1),
    cableMachine: AutoMovieArchetypeCableMachine.create({ ...GYM_INPUTS.cableMachine.crossover, colors: all(AutoMovieArchetypeCableMachine.COLORS) }),
    footballGoal: AutoMovieArchetypeFieldGoal.create({ ...SPORT_INPUTS.footballGoal, kind: "footballGoal", colors: { frame: OWN, stay: OWN, net: OWN } }, 1),
    golfClub: AutoMovieArchetypeGolfClub.create({ ...SPORT_INPUTS.iron, kind: "driver", colors: all(AutoMovieArchetypeGolfClub.COLORS) }, 1),
    kendoMen: AutoMovieArchetypeKendoMen.create({ ...SPORT_INPUTS.men, colors: all(AutoMovieArchetypeKendoMen.COLORS) }),
    snowboard: AutoMovieArchetypeSnowboard.create({ ...SPORT_INPUTS.snowboard, colors: all(AutoMovieArchetypeSnowboard.COLORS) }),
    springboard: AutoMovieArchetypeSpringboard.create({ ...GYM_INPUTS.springboard, colors: all(AutoMovieArchetypeSpringboard.COLORS) }),
    throwingCircle: AutoMovieArchetypeThrowingCircle.create({ ...SPORT_INPUTS.throwingCircle, event: "shot", colors: all(AutoMovieArchetypeThrowingCircle.COLORS) }, 1),
  };
  for (const [name, declaration] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual([...painted(declaration)], [OWN]);
    });

  test("what an author leaves out keeps its authored color", () => {
    const { COLORS } = AutoMovieArchetypeTrapBar;
    const bar = painted(AutoMovieArchetypeTrapBar.create({ ...GYM_INPUTS.trapBar, colors: { frame: OWN } }));
    assert.ok(bar.has(OWN) && bar.has(COLORS.sleeves) && !bar.has(COLORS.frame));
    const press = painted(AutoMovieArchetypeLegPress.create({ ...GYM_INPUTS.legPress, colors: { pads: OWN } }));
    assert.ok(press.has(OWN) && press.has(AutoMovieArchetypeLegPress.COLORS.frame));
  });

  test("the kind of a golf club colors its head until its author does", () => {
    const head = (colors?: { head: string }): string | undefined =>
      AutoMovieArchetypeGolfClub.create({ ...SPORT_INPUTS.iron, kind: "driver", colors }, 1).parts.find(({ id }) => id === "head")!.color;
    assert.equal(head(), "#2c2f33");
    assert.equal(head({ head: OWN }), OWN);
  });
});
