import type { IAutoMovieCompilerReference, IAutoMoviePart } from "@automovie/interface";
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

function collectColors(
  part: IAutoMoviePart | IAutoMovieCompilerReference<"part-model">,
  out: [string, string | undefined][] = [],
  prefix = "",
): [string, string | undefined][] {
  if (!("type" in part)) return out;
  if (part.type === "leaf") {
    out.push([prefix, part.element.color]);
    return out;
  }
  if (part.type !== "assembly") return out;
  for (const [key, use] of Object.entries(part.uses)) {
    collectColors(use.part, out, prefix ? `${prefix}/${key}` : key);
  }
  if (part.webs !== undefined) {
    for (const [key, web] of Object.entries(part.webs)) {
      out.push([prefix ? `${prefix}/${key}` : key, web.color]);
    }
  }
  return out;
}

const painted = (part: IAutoMoviePart): Set<string | undefined> =>
  new Set(collectColors(part).map(([, color]) => color));

describe("colors of sport and gym apparatus", () => {
  const made: Readonly<Record<string, IAutoMoviePart>> = {
    balanceBeam: AutoMovieArchetypeBalanceBeam.part({
      massKg: GYM_INPUTS.balanceBeam.mass,
      colors: all(AutoMovieArchetypeBalanceBeam.COLORS),
    }),
    bowlingPin: AutoMovieArchetypeBowlingPin.part({
      colors: all(AutoMovieArchetypeBowlingPin.COLORS),
    }),
    cableMachine: AutoMovieArchetypeCableMachine.part({
      colors: all(AutoMovieArchetypeCableMachine.COLORS),
    }),
    footballGoal: AutoMovieArchetypeFieldGoal.part({
      kind: "footballGoal",
      massKg: SPORT_INPUTS.footballGoal.mass,
      colors: { frame: OWN, stay: OWN, net: OWN },
    }),
    golfClub: AutoMovieArchetypeGolfClub.part({
      kind: "driver",
      colors: all(AutoMovieArchetypeGolfClub.COLORS),
    }),
    kendoMen: AutoMovieArchetypeKendoMen.part({
      colors: all(AutoMovieArchetypeKendoMen.COLORS),
    }),
    snowboard: AutoMovieArchetypeSnowboard.part({
      colors: all(AutoMovieArchetypeSnowboard.COLORS),
    }),
    springboard: AutoMovieArchetypeSpringboard.part({
      massKg: GYM_INPUTS.springboard.mass,
      colors: all(AutoMovieArchetypeSpringboard.COLORS),
    }),
    throwingCircle: AutoMovieArchetypeThrowingCircle.part({
      event: "shot",
      massKg: SPORT_INPUTS.throwingCircle.mass,
      lineHeight: SPORT_INPUTS.throwingCircle.lineHeight,
      colors: all(AutoMovieArchetypeThrowingCircle.COLORS),
    }),
  };
  for (const [name, part] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual([...painted(part)], [OWN]);
    });

  test("what an author leaves out keeps its authored color", () => {
    const { COLORS } = AutoMovieArchetypeTrapBar;
    const bar = painted(AutoMovieArchetypeTrapBar.part({ colors: { frame: OWN } }));
    assert.ok(bar.has(OWN) && bar.has(COLORS.sleeves) && !bar.has(COLORS.frame));
    const press = painted(AutoMovieArchetypeLegPress.part({ colors: { pads: OWN } }));
    assert.ok(press.has(OWN) && press.has(AutoMovieArchetypeLegPress.COLORS.frame));
  });

  test("the kind of a golf club colors its head until its author does", () => {
    const head = (colors?: { head: string }): string | undefined =>
      collectColors(AutoMovieArchetypeGolfClub.part({ kind: "driver", colors })).find(([id]) =>
        id.endsWith("head"),
      )?.[1];
    assert.equal(head(), "#2c2f33");
    assert.equal(head({ head: OWN }), OWN);
  });
});
