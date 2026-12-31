import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeGroomingBrush } from "../../internal/models/animals/equid/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeSqueezeTube } from "../../internal/models/props/container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeZipperPouch } from "../../internal/models/props/container/AutoMovieArchetypeZipperPouch";
import { AutoMovieArchetypeAxillaryCrutch } from "../../internal/models/props/equipment/AutoMovieArchetypeAxillaryCrutch";
import { AutoMovieArchetypeBanknote } from "../../internal/models/props/equipment/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeChessBoard } from "../../internal/models/props/equipment/AutoMovieArchetypeChessBoard";
import { AutoMovieArchetypeChessPiece } from "../../internal/models/props/equipment/AutoMovieArchetypeChessPiece";
import { AutoMovieArchetypeChoppingBlock } from "../../internal/models/props/equipment/AutoMovieArchetypeChoppingBlock";
import { AutoMovieArchetypeCigarette } from "../../internal/models/props/equipment/AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeClipboard } from "../../internal/models/props/equipment/AutoMovieArchetypeClipboard";
import { AutoMovieArchetypeCrutch } from "../../internal/models/props/equipment/AutoMovieArchetypeCrutch";
import { AutoMovieArchetypeDie } from "../../internal/models/props/equipment/AutoMovieArchetypeDie";
import { AutoMovieArchetypeEasel } from "../../internal/models/props/equipment/AutoMovieArchetypeEasel";
import { AutoMovieArchetypeFireExtinguisher } from "../../internal/models/props/equipment/AutoMovieArchetypeFireExtinguisher";
import { AutoMovieArchetypeGamingChip } from "../../internal/models/props/equipment/AutoMovieArchetypeGamingChip";
import { AutoMovieArchetypeHoseLine } from "../../internal/models/props/equipment/AutoMovieArchetypeHoseLine";
import { AutoMovieArchetypeInfant } from "../../internal/models/props/equipment/AutoMovieArchetypeInfant";
import { AutoMovieArchetypeLipstick } from "../../internal/models/props/equipment/AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeLongCane } from "../../internal/models/props/equipment/AutoMovieArchetypeLongCane";
import { AutoMovieArchetypeLure } from "../../internal/models/props/equipment/AutoMovieArchetypeLure";
import { AutoMovieArchetypeNecklace } from "../../internal/models/props/equipment/AutoMovieArchetypeNecklace";
import { AutoMovieArchetypePalette } from "../../internal/models/props/equipment/AutoMovieArchetypePalette";
import { AutoMovieArchetypePaper } from "../../internal/models/props/equipment/AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "../../internal/models/props/equipment/AutoMovieArchetypePen";
import { AutoMovieArchetypePlayingCard } from "../../internal/models/props/equipment/AutoMovieArchetypePlayingCard";
import { AutoMovieArchetypeScenicParadeBanner } from "../../internal/models/props/equipment/AutoMovieArchetypeScenicParadeBanner";
import { AutoMovieArchetypeScenicStandard } from "../../internal/models/props/equipment/AutoMovieArchetypeScenicStandard";
import { AutoMovieArchetypeSnorkel } from "../../internal/models/props/equipment/AutoMovieArchetypeSnorkel";
import { AutoMovieArchetypeToothbrush } from "../../internal/models/props/equipment/AutoMovieArchetypeToothbrush";
import { AutoMovieArchetypeBook } from "../../internal/models/props/household/AutoMovieArchetypeBook";
import { AutoMovieArchetypeChopsticks } from "../../internal/models/props/household/AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeCleaning } from "../../internal/models/props/household/AutoMovieArchetypeCleaning";
import { AutoMovieArchetypeComb } from "../../internal/models/props/household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeFood } from "../../internal/models/props/household/AutoMovieArchetypeFood";
import { AutoMovieArchetypeHandkerchief } from "../../internal/models/props/household/AutoMovieArchetypeHandkerchief";
import { AutoMovieArchetypeLighter } from "../../internal/models/props/household/AutoMovieArchetypeLighter";
import { AutoMovieArchetypePetBowl } from "../../internal/models/props/household/AutoMovieArchetypePetBowl";
import { AutoMovieArchetypePotteryWheel } from "../../internal/models/props/household/AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypeTissue } from "../../internal/models/props/household/AutoMovieArchetypeTissue";
import { AutoMovieArchetypeScissors } from "../../internal/models/props/tool/AutoMovieArchetypeScissors";
import { AutoMovieArchetypeShavingRazor } from "../../internal/models/props/tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeSpinningRod } from "../../internal/models/props/tool/AutoMovieArchetypeSpinningRod";
import { AutoMovieArchetypeSeatbeltTongue } from "../../internal/models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";
import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { CLICK_PEN_INPUTS } from "./internal/CLICK_PEN_INPUTS";
import { FISHING_INPUTS } from "./internal/FISHING_INPUTS";
import { MOBILITY_INPUTS } from "./internal/MOBILITY_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";

const OWN = "#010203";

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

const painted = ({ parts, lines = [] }: IAutoMovieModelDeclaration<string, string>): (string | undefined)[] => [
  ...new Set([...parts, ...lines].map(({ color }) => color)),
];

const pieces = { mass: 0.03, colors: { white: OWN, black: OWN } } as const;

const banner = { width: 4, panelHeight: 1.1, depth: 0.003, poleHeight: 2.6, poleDiameter: 0.05, mass: 7 };
const standard = { length: 2.4, shaftDiameter: 0.05, headSpan: 0.9, faceDepth: 0.004, mass: 3.2 };

describe("colors of small accessories", () => {
  const made: Readonly<Record<string, IAutoMovieModelDeclaration<string, string>>> = {
    groomingBrush: AutoMovieArchetypeGroomingBrush.create({ mass: 0.2, backThickness: 0.02, colors: all(AutoMovieArchetypeGroomingBrush.COLORS) }, 1),
    handkerchief: AutoMovieArchetypeHandkerchief.create({ ...AutoMovieArchetypeHandkerchief.REFERENCE, color: OWN }),
    petBowl: AutoMovieArchetypePetBowl.create({ kind: "bowl", ...AutoMovieArchetypePetBowl.REFERENCE.bowl, colors: all(AutoMovieArchetypePetBowl.COLORS.bowl) }),
    foodScoop: AutoMovieArchetypePetBowl.create({ kind: "foodScoop", ...AutoMovieArchetypePetBowl.REFERENCE.foodScoop, colors: all(AutoMovieArchetypePetBowl.COLORS.foodScoop) }),
    foodBag: AutoMovieArchetypePetBowl.create({ kind: "foodBag", ...AutoMovieArchetypePetBowl.REFERENCE.foodBag, colors: all(AutoMovieArchetypePetBowl.COLORS.foodBag) }),
    seatbeltTongue: AutoMovieArchetypeSeatbeltTongue.create({ ...AutoMovieArchetypeSeatbeltTongue.REFERENCE, colors: all(AutoMovieArchetypeSeatbeltTongue.COLORS) }),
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
    axillaryCrutch: AutoMovieArchetypeAxillaryCrutch.create({ ...MOBILITY_INPUTS.AxillaryCrutch, colors: all(AutoMovieArchetypeAxillaryCrutch.COLORS) }, 1),
    crutch: AutoMovieArchetypeCrutch.create({ ...MOBILITY_INPUTS.Crutch, colors: all(AutoMovieArchetypeCrutch.COLORS) }, 1),
    longCane: AutoMovieArchetypeLongCane.create({ ...MOBILITY_INPUTS.LongCane, colors: all(AutoMovieArchetypeLongCane.COLORS) }),
    banknote: AutoMovieArchetypeBanknote.create({ colors: all(AutoMovieArchetypeBanknote.COLORS) }),
    book: AutoMovieArchetypeBook.create({ ...AutoMovieArchetypeBook.REFERENCE, colors: all(AutoMovieArchetypeBook.COLORS) }),
    chessBoard: AutoMovieArchetypeChessBoard.create({ ...TABLETOP_INPUTS.board, colors: all(AutoMovieArchetypeChessBoard.COLORS) }),
    king: AutoMovieArchetypeChessPiece.create({ ...pieces, kind: "king", side: "white" }),
    queen: AutoMovieArchetypeChessPiece.create({ ...pieces, kind: "queen", side: "black" }),
    knight: AutoMovieArchetypeChessPiece.create({ ...pieces, kind: "knight", side: "white" }),
    rook: AutoMovieArchetypeChessPiece.create({ ...pieces, kind: "rook", side: "black" }),
    pawn: AutoMovieArchetypeChessPiece.create({ ...pieces, kind: "pawn", side: "white" }),
    choppingBlock: AutoMovieArchetypeChoppingBlock.create({ ...ACCESSORY_INPUTS.choppingBlock, colors: all(AutoMovieArchetypeChoppingBlock.COLORS) }),
    chopsticks: AutoMovieArchetypeChopsticks.create({ colors: all(AutoMovieArchetypeChopsticks.COLORS) }),
    cigarette: AutoMovieArchetypeCigarette.create({ ...ACCESSORY_INPUTS.smoking.cigarette, colors: all(AutoMovieArchetypeCigarette.COLORS) }),
    clipboard: AutoMovieArchetypeClipboard.create({ model: "56055", colors: all(AutoMovieArchetypeClipboard.COLORS) }),
    comb: AutoMovieArchetypeComb.create({ ...CARE_INPUTS.comb, colors: all(AutoMovieArchetypeComb.COLORS) }),
    die: AutoMovieArchetypeDie.create({ mass: 0.005, colors: all(AutoMovieArchetypeDie.COLORS) }),
    easel: AutoMovieArchetypeEasel.create({ ...TABLETOP_INPUTS.easel, colors: all(AutoMovieArchetypeEasel.COLORS) }),
    extinguisher: AutoMovieArchetypeFireExtinguisher.create({ colors: all(AutoMovieArchetypeFireExtinguisher.COLORS) }),
    bread: AutoMovieArchetypeFood.create({ ...ACCESSORY_INPUTS.food.bread, colors: all(AutoMovieArchetypeFood.COLORS) }),
    apple: AutoMovieArchetypeFood.create({ kind: "apple", colors: all(AutoMovieArchetypeFood.COLORS) }, 1),
    drumstick: AutoMovieArchetypeFood.create({ ...ACCESSORY_INPUTS.food.drumstick, colors: all(AutoMovieArchetypeFood.COLORS) }),
    chip: AutoMovieArchetypeGamingChip.create({ ...TABLETOP_INPUTS.chip, colors: all(AutoMovieArchetypeGamingChip.COLORS) }),
    infant: AutoMovieArchetypeInfant.create({ length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1, colors: all(AutoMovieArchetypeInfant.COLORS) }),
    lure: AutoMovieArchetypeLure.create({ ...FISHING_INPUTS.lure, colors: all(AutoMovieArchetypeLure.COLORS) }),
    hose: AutoMovieArchetypeHoseLine.create({ colors: all(AutoMovieArchetypeHoseLine.COLORS) }),
    lighter: AutoMovieArchetypeLighter.create({ model: "J26", colors: all(AutoMovieArchetypeLighter.COLORS) }),
    lipstick: AutoMovieArchetypeLipstick.create({ ...CARE_INPUTS.lipstick, capLength: 0.03, colors: all(AutoMovieArchetypeLipstick.COLORS) }, 1),
    necklace: AutoMovieArchetypeNecklace.create({ kind: "chain", colors: { loop: OWN, pendant: OWN } }, 1),
    palette: AutoMovieArchetypePalette.create({ kind: "palette", color: OWN }),
    sewnCloth: AutoMovieArchetypePalette.create({ kind: "cloth", color: OWN }),
    sponge: AutoMovieArchetypeCleaning.create({ kind: "sponge", mass: 0.02, color: OWN }, 1),
    roundel: AutoMovieArchetypeScenicStandard.create({ kind: "roundel", ...standard, colors: { panel: OWN, staff: OWN } }),
  };
  for (const [name, declaration] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual(painted(declaration), [OWN]);
      if (name === "axillaryCrutch" || name === "crutch" || name === "longCane") {
        const { model } = prepareArchetype(declaration);
        const colors = new Map(model.materials.map(({ id, baseColor }) => [id, baseColor.hex]));
        assert.ok(model.parts.length > 0, name);
        for (const part of model.parts) {
          assert.ok(part.material !== null, part.id);
          assert.equal(colors.get(part.material), OWN, part.id);
        }
      }
      if (name === "toothbrush" || name === "lure") {
        const { model } = prepareArchetype(declaration);
        const colors = new Map(model.materials.map(({ id, baseColor }) => [id, baseColor.hex]));
        const grouped = model.parts.filter(({ id }) => /tuft|HookPoint/.test(id));
        assert.ok(grouped.length > 0);
        for (const part of grouped) {
          assert.ok(part.material !== null, part.id);
          assert.equal(colors.get(part.material), OWN, part.id);
        }
      }
    });

  test("a suit is red or black until its author colors it", () => {
    const suit = (kind: AutoMovieArchetypePlayingCard.Suit): string | undefined =>
      AutoMovieArchetypePlayingCard.create({ ...TABLETOP_INPUTS.card, suit: kind }).parts.find(({ id }) => id === "suit")!.color;
    assert.equal(suit("hearts"), suit("diamonds"));
    assert.equal(suit("spades"), suit("clubs"));
    assert.notEqual(suit("hearts"), suit("spades"));
  });

  test("a toothbrush has as many rows of tufts as its author states", () => {
    const rows = (count?: number): number => {
      const { model } = prepareArchetype(AutoMovieArchetypeToothbrush.create({
        ...CARE_INPUTS.toothbrush,
        ...(count === undefined ? {} : { build: { rows: count, rowSpacing: 0.22, tuft: 0.18 } }),
      }));
      const names = model.parts.flatMap(({ id }) => /^tuft\d+/.exec(id)?.[0] ?? []);
      return new Set(names).size;
    };
    assert.equal(rows(), 3);
    assert.equal(rows(4), 4);
  });
});
