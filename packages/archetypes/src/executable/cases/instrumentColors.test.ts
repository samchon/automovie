import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeBugle } from "../../internal/models/music/AutoMovieArchetypeBugle";
import { AutoMovieArchetypeCello } from "../../internal/models/music/AutoMovieArchetypeCello";
import { AutoMovieArchetypeDeskBoomMic } from "../../internal/models/music/AutoMovieArchetypeDeskBoomMic";
import { AutoMovieArchetypeDjDeck } from "../../internal/models/music/AutoMovieArchetypeDjDeck";
import { AutoMovieArchetypeDrumKit } from "../../internal/models/music/AutoMovieArchetypeDrumKit";
import { AutoMovieArchetypeGuitar } from "../../internal/models/music/AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeHarp } from "../../internal/models/music/AutoMovieArchetypeHarp";
import { AutoMovieArchetypeInstrumentAccessory } from "../../internal/models/music/AutoMovieArchetypeInstrumentAccessory";
import { AutoMovieArchetypeMicrophone } from "../../internal/models/music/AutoMovieArchetypeMicrophone";
import { AutoMovieArchetypeSideDrum } from "../../internal/models/music/AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeUprightPiano } from "../../internal/models/music/AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeViolin } from "../../internal/models/music/AutoMovieArchetypeViolin";
import { AutoMovieArchetypeWindInstrument } from "../../internal/models/music/AutoMovieArchetypeWindInstrument";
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
    cello: AutoMovieArchetypeCello.create({
      kind: "cello",
      ...AutoMovieArchetypeCello.REFERENCE.cello,
      colors: all(AutoMovieArchetypeCello.COLORS),
    }),
    celloBow: AutoMovieArchetypeCello.create({
      kind: "bow",
      ...AutoMovieArchetypeCello.REFERENCE.bow,
      colors: all(AutoMovieArchetypeCello.BOW_COLORS),
    }),
    deskBoomMic: AutoMovieArchetypeDeskBoomMic.create({
      ...AutoMovieArchetypeDeskBoomMic.REFERENCE,
      colors: all(AutoMovieArchetypeDeskBoomMic.COLORS),
    }),
    djDeck: AutoMovieArchetypeDjDeck.create({
      ...AutoMovieArchetypeDjDeck.REFERENCE,
      colors: all(AutoMovieArchetypeDjDeck.COLORS),
    }),
    drumKit: AutoMovieArchetypeDrumKit.create({
      ...AutoMovieArchetypeDrumKit.REFERENCE,
      colors: all(AutoMovieArchetypeDrumKit.COLORS),
    }),
    flute: AutoMovieArchetypeWindInstrument.create({
      kind: "flute",
      ...AutoMovieArchetypeWindInstrument.REFERENCE.flute,
      colors: { flute: all(AutoMovieArchetypeWindInstrument.COLORS.flute) },
    }),
    guitar: AutoMovieArchetypeGuitar.create({
      ...INSTRUMENT_INPUTS.guitar,
      colors: all(AutoMovieArchetypeGuitar.COLORS),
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
    saxophone: AutoMovieArchetypeWindInstrument.create({
      kind: "saxophone",
      ...AutoMovieArchetypeWindInstrument.REFERENCE.saxophone,
      colors: {
        saxophone: all(AutoMovieArchetypeWindInstrument.COLORS.saxophone),
      },
    }),
    saxophoneStrap: AutoMovieArchetypeInstrumentAccessory.create({
      kind: "saxophoneStrap",
      ...REFERENCE.saxophoneStrap,
      colors: all(COLORS.saxophoneStrap),
    }),
    sideDrum: AutoMovieArchetypeSideDrum.create({
      colors: all(AutoMovieArchetypeSideDrum.COLORS),
    }),
    trumpet: AutoMovieArchetypeWindInstrument.create({
      kind: "trumpet",
      ...AutoMovieArchetypeWindInstrument.REFERENCE.trumpet,
      colors: { trumpet: all(AutoMovieArchetypeWindInstrument.COLORS.trumpet) },
    }),
    uprightPiano: AutoMovieArchetypeUprightPiano.create({
      ...INSTRUMENT_INPUTS.uprightPiano,
      colors: all(AutoMovieArchetypeUprightPiano.COLORS),
    }),
    violin: AutoMovieArchetypeViolin.create({
      ...INSTRUMENT_INPUTS.violin,
      colors: all(AutoMovieArchetypeViolin.COLORS),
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
