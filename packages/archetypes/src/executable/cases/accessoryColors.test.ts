import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeSqueezeTube } from "../../models/props/container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";
import { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "../../models/props/equipment/AutoMovieArchetypePen";
import { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";
import { AutoMovieArchetypeScenicParadeBanner } from "../../models/props/equipment/AutoMovieArchetypeScenicParadeBanner";
import { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";
import { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";
import { AutoMovieArchetypeToothbrush } from "../../models/props/equipment/AutoMovieArchetypeToothbrush";
import { AutoMovieArchetypePotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypeTissue } from "../../models/props/household/AutoMovieArchetypeTissue";
import { AutoMovieArchetypeScissors } from "../../models/props/tool/AutoMovieArchetypeScissors";
import { AutoMovieArchetypeShavingRazor } from "../../models/props/tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { CLICK_PEN_INPUTS } from "./internal/CLICK_PEN_INPUTS";
import { FISHING_INPUTS } from "./internal/FISHING_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";

const OWN = "#010203";

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

const painted = ({ parts, lines = [] }: IAutoMovieModelDeclaration<string, string>): (string | undefined)[] => [
  ...new Set([...parts, ...lines].map(({ color }) => color)),
];

const banner = { width: 4, panelHeight: 1.1, depth: 0.003, poleHeight: 2.6, poleDiameter: 0.05, mass: 7 };
const standard = { length: 2.4, shaftDiameter: 0.05, headSpan: 0.9, faceDepth: 0.004, mass: 3.2 };

describe("colors of small accessories", () => {
  const made: Readonly<Record<string, IAutoMovieModelDeclaration<string, string>>> = {
    sheet: AutoMovieArchetypePaper.create({ ...STATIONERY_INPUTS.paper, format: "sheet", colors: all(AutoMovieArchetypePaper.COLORS) }),
    map: AutoMovieArchetypePaper.create({ ...STATIONERY_INPUTS.map, format: "foldedMap", panels: 4, colors: all(AutoMovieArchetypePaper.COLORS) }, 1),
    pen: AutoMovieArchetypePen.create({ ...CLICK_PEN_INPUTS, colors: all(AutoMovieArchetypePen.COLORS) }),
    card: AutoMovieArchetypePlayingCard.create({ ...TABLETOP_INPUTS.card, colors: { ...all(AutoMovieArchetypePlayingCard.COLORS), suit: OWN } }),
    potteryWheel: AutoMovieArchetypePotteryWheel.create({ colors: all(AutoMovieArchetypePotteryWheel.COLORS) }),
    scissors: AutoMovieArchetypeScissors.create({ colors: all(AutoMovieArchetypeScissors.COLORS) }),
    razor: AutoMovieArchetypeShavingRazor.create({ ...CARE_INPUTS.razor, model: "gilletteMach3", colors: all(AutoMovieArchetypeShavingRazor.COLORS) }),
    snorkel: AutoMovieArchetypeSnorkel.create({ ...ACCESSORY_INPUTS.snorkel, colors: all(AutoMovieArchetypeSnorkel.COLORS) }),
    tube: AutoMovieArchetypeSqueezeTube.create({ ...CARE_INPUTS.tube, model: "alltub25", colors: all(AutoMovieArchetypeSqueezeTube.COLORS) }, 1),
    tissue: AutoMovieArchetypeTissue.create({ ...CARE_INPUTS.tissue, colors: all(AutoMovieArchetypeTissue.COLORS) }),
    toothbrush: AutoMovieArchetypeToothbrush.create({ ...CARE_INPUTS.toothbrush, colors: all(AutoMovieArchetypeToothbrush.COLORS) }),
    rod: AutoMovieArchetypeSpinningRod.create({ ...FISHING_INPUTS.rod, colors: all(AutoMovieArchetypeSpinningRod.COLORS) }),
    pouch: AutoMovieArchetypeZipperPouch.create({ colors: { ...all(AutoMovieArchetypeZipperPouch.COLORS), cloth: OWN } }),
    paradeBanner: AutoMovieArchetypeScenicParadeBanner.create({ ...banner, colors: { panel: OWN, poles: OWN } }),
    standard: AutoMovieArchetypeScenicStandard.create({ kind: "banner", ...standard, colors: { panel: OWN, staff: OWN } }),
    roundel: AutoMovieArchetypeScenicStandard.create({ kind: "roundel", ...standard, colors: { panel: OWN, staff: OWN } }),
  };
  for (const [name, declaration] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual(painted(declaration), [OWN]);
    });

  test("a suit is red or black until its author colors it", () => {
    const suit = (kind: AutoMovieArchetypePlayingCard.Suit): string | undefined =>
      AutoMovieArchetypePlayingCard.create({ ...TABLETOP_INPUTS.card, suit: kind }).parts.find(({ id }) => id === "suit")!.color;
    assert.equal(suit("hearts"), suit("diamonds"));
    assert.equal(suit("spades"), suit("clubs"));
    assert.notEqual(suit("hearts"), suit("spades"));
  });

  test("a toothbrush has as many rows of tufts as its author states", () => {
    const rows = (count?: number): number =>
      AutoMovieArchetypeToothbrush.create({
        ...CARE_INPUTS.toothbrush,
        ...(count === undefined ? {} : { build: { rows: count, rowSpacing: 0.22, tuft: 0.18 } }),
      }).repeats!.length;
    assert.equal(rows(), 3);
    assert.equal(rows(4), 4);
  });
});
