import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";
import { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { INSTRUMENT_INPUTS } from "./internal/INSTRUMENT_INPUTS";
import { MICROPHONE_INPUTS } from "./internal/MICROPHONE_INPUTS";

const OWN = "#010203";
const { COLORS, REFERENCE } = AutoMovieArchetypeInstrumentAccessory;

/** The author's one color for each name that has a color. */
const all = <Name extends string>(
  colors: Readonly<Record<Name, string>>,
): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<
    Name,
    string
  >;

const painted = ({
  parts,
}: IAutoMovieModelDeclaration<string, string>): (string | undefined)[] => [
  ...new Set(parts.map(({ color }) => color)),
];

describe("colors of instruments and what goes with them", () => {
  const made: Readonly<
    Record<string, IAutoMovieModelDeclaration<string, string>>
  > = {
    bugle: AutoMovieArchetypeBugle.create({
      ...INSTRUMENT_INPUTS.bugle,
      colors: all(AutoMovieArchetypeBugle.COLORS),
    }),
    guitarStrap: AutoMovieArchetypeInstrumentAccessory.create({
      kind: "guitarStrap",
      ...REFERENCE.guitarStrap,
      colors: all(COLORS.guitarStrap),
    }),
    harp: AutoMovieArchetypeHarp.create({
      ...AutoMovieArchetypeHarp.REFERENCE,
      colors: all(AutoMovieArchetypeHarp.COLORS),
    }),
    microphoneBoomStand: AutoMovieArchetypeMicrophone.create({
      ...MICROPHONE_INPUTS.boomStand,
      colors: all(AutoMovieArchetypeMicrophone.COLORS),
    }),
    microphoneHandheld: AutoMovieArchetypeMicrophone.create({
      ...MICROPHONE_INPUTS.handheld,
      colors: all(AutoMovieArchetypeMicrophone.COLORS),
    }),
    microphoneStraightStand: AutoMovieArchetypeMicrophone.create({
      ...MICROPHONE_INPUTS.straightStand,
      colors: all(AutoMovieArchetypeMicrophone.COLORS),
    }),
    plectrum: AutoMovieArchetypeInstrumentAccessory.create({
      kind: "plectrum",
      ...REFERENCE.plectrum,
      colors: all(COLORS.plectrum),
    }),
    saxophoneStrap: AutoMovieArchetypeInstrumentAccessory.create({
      kind: "saxophoneStrap",
      ...REFERENCE.saxophoneStrap,
      colors: all(COLORS.saxophoneStrap),
    }),
  };
  for (const [name, declaration] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual(painted(declaration), [OWN]);
    });

  test("what an author leaves out keeps its authored color", () => {
    const harp = painted(
      AutoMovieArchetypeHarp.create({
        ...AutoMovieArchetypeHarp.REFERENCE,
        colors: { frame: OWN },
      }),
    );
    assert.ok(harp.includes(OWN));
    assert.ok(harp.includes(AutoMovieArchetypeHarp.COLORS.strings));
    assert.ok(!harp.includes(AutoMovieArchetypeHarp.COLORS.frame));
  });
});
