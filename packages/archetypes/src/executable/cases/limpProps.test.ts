import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { AutoMovieArchetypeZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";
import { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { AutoMovieArchetypeBanknote } from "../../models/props/equipment/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeFaceMask } from "../../models/props/equipment/AutoMovieArchetypeFaceMask";
import { AutoMovieArchetypeMedal } from "../../models/props/equipment/AutoMovieArchetypeMedal";
import { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import { AutoMovieArchetypePalette } from "../../models/props/equipment/AutoMovieArchetypePalette";
import { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";
import { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import { AutoMovieArchetypeScenicParadeBanner } from "../../models/props/equipment/AutoMovieArchetypeScenicParadeBanner";
import { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";
import { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";
import { AutoMovieArchetypeCleaning } from "../../models/props/household/AutoMovieArchetypeCleaning";
import { AutoMovieArchetypeHandkerchief } from "../../models/props/household/AutoMovieArchetypeHandkerchief";
import { AutoMovieArchetypeTissue } from "../../models/props/household/AutoMovieArchetypeTissue";
import { AutoMovieArchetypeTissueBox } from "../../models/props/household/AutoMovieArchetypeTissueBox";
import { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { CONTAINER_INPUTS } from "./internal/CONTAINER_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { TEXTILE_INPUTS } from "./internal/TEXTILE_INPUTS";
import { WEARABLE_INPUTS } from "./internal/WEARABLE_INPUTS";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { publishedParts } from "./internal/publishedParts";

const FILE = "src/executable/cases/limpProps.test.ts";

/** Authored values: no cloth was measured. */
const SHEET = {
  fabric: { bending: 2e-5, warp: 4000, weft: 3000 },
  source: "Authored for this test.",
} as const;

/** A watch lying with its strap straight. */
const WATCH = { depth: 0.22, thickness: 0.002, strapWidth: 0.018 } as const;

type Sheet = typeof SHEET | undefined;

const scarf = (sheet: Sheet): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeScarf.create({
    location: { file: FILE, line: 48, column: 3 },
    ...AutoMovieArchetypeScarf.REFERENCE.singleLoop,
    sheet,
  });

interface ILimpProp {
  create: (sheet: Sheet) => IAutoMovieModelDeclaration;
  parts: readonly string[];
  along: "x" | "y" | "z";
  held: readonly string[];

  /** The seams of one part alone, where each hangs from its own. */
  heldBy?: Readonly<Record<string, readonly string[]>>;
}

const PROPS: Readonly<Record<string, ILimpProp>> = {
  tote: {
    create: (sheet) =>
      AutoMovieArchetypeBag.create({
        location: { file: FILE, line: 34, column: 7 },
        ...CONTAINER_INPUTS.bag.tote,
        sheet,
      }),
    parts: ["wall-back", "wall-front", "wall-left", "wall-right"],
    along: "y",
    held: ["handle-left", "handle-right", "strap-left", "strap-right", "inside"],
  },
  necktie: {
    create: (sheet) =>
      AutoMovieArchetypeNecktie.create({
        location: { file: FILE, line: 45, column: 7 },
        kind: "necktie",
        ...AutoMovieArchetypeNecktie.REFERENCE.necktie,
        sheet,
      }),
    parts: ["tail", "wideBlade"],
    along: "y",
    held: ["knot"],
  },
  bowtie: {
    create: (sheet) =>
      AutoMovieArchetypeNecktie.create({
        location: { file: FILE, line: 57, column: 7 },
        kind: "bowtie",
        ...AutoMovieArchetypeNecktie.REFERENCE.bowtie,
        sheet,
      }),
    parts: ["leftWing", "rightWing"],
    along: "x",
    held: ["knot"],
  },
  belt: {
    create: (sheet) =>
      AutoMovieArchetypeAccessoryWearable.create({
        location: { file: FILE, line: 69, column: 7 },
        kind: "belt",
        ...AutoMovieArchetypeAccessoryWearable.REFERENCE.belt,
        sheet,
      }),
    parts: ["strap"],
    along: "x",
    held: ["buckle"],
  },
  tissue: {
    create: (sheet) =>
      AutoMovieArchetypeTissue.create({
        location: { file: FILE, line: 84, column: 7 },
        ...CARE_INPUTS.tissue,
        sheet,
      }),
    parts: ["sheet"],
    along: "z",
    held: ["grip"],
  },
  "cleaning cloth": {
    create: (sheet) =>
      AutoMovieArchetypeCleaning.create(
        {
          location: { file: FILE, line: 95, column: 7 },
          kind: "cloth",
          sheet,
        },
        1,
      ),
    parts: ["cloth"],
    along: "z",
    held: ["grip"],
  },
  "playing card": {
    create: (sheet) =>
      AutoMovieArchetypePlayingCard.create({
        location: { file: FILE, line: 84, column: 7 },
        ...TABLETOP_INPUTS.card,
        sheet,
      }),
    parts: ["card"],
    along: "z",
    held: ["grip"],
  },
  ...Object.fromEntries(
    (["cloth", "ribbon"] as const).map((kind): [string, ILimpProp] => [
      `sewn ${kind}`,
      {
        create: (sheet) =>
          AutoMovieArchetypePalette.create({
            location: { file: FILE, line: 98, column: 11 },
            kind,
            sheet,
          }),
        parts: ["board"],
        along: "x",
        held: ["grip"],
      },
    ]),
  ),
  "zipper pouch": {
    create: (sheet) =>
      AutoMovieArchetypeZipperPouch.create({
        location: { file: FILE, line: 138, column: 7 },
        sheet,
      }),
    parts: ["wall--1", "end--1", "wall-1", "end-1"],
    along: "y",
    held: ["mouth--1", "mouth-1", "mouth-end--1", "mouth-end-1", "rest"],
  },
  "paper sheet": {
    create: (sheet) =>
      AutoMovieArchetypePaper.create({
        location: { file: FILE, line: 148, column: 7 },
        ...STATIONERY_INPUTS.paper,
        format: "sheet",
        sheet,
      }),
    parts: ["sheet"],
    along: "z",
    held: ["grip"],
  },
  "parade banner": {
    create: (sheet) =>
      AutoMovieArchetypeScenicParadeBanner.create({
        location: { file: FILE, line: 135, column: 7 },
        ...TEXTILE_INPUTS.parade,
        sheet,
      }),
    parts: ["panel"],
    along: "x",
    held: ["leftSeam", "rightSeam"],
  },
  "blanket": {
    create: (sheet) =>
      AutoMovieArchetypeBlanket.create({
        location: { file: FILE, line: 206, column: 7 },
        ...AutoMovieArchetypeBlanket.REFERENCE.throw,
        kind: "throw",
        sheet,
      }),
    parts: ["panel"],
    along: "z",
    held: ["topEdgeCenter"],
  },
  "opened handkerchief": {
    create: (sheet) =>
      AutoMovieArchetypeHandkerchief.create({
        location: { file: FILE, line: 218, column: 7 },
        ...AutoMovieArchetypeHandkerchief.REFERENCE,
        state: "draped",
        sheet,
      }),
    parts: ["panel"],
    along: "z",
    held: ["grip"],
  },
  "tissue out of its box": {
    create: (sheet) =>
      AutoMovieArchetypeTissueBox.create({
        location: { file: FILE, line: 230, column: 7 },
        kind: "cube",
        ...AutoMovieArchetypeTissueBox.REFERENCE.cube,
        sheet,
      }),
    parts: ["tissueFan"],
    along: "y",
    held: ["tissueRoot"],
  },
  "standard's banner": {
    create: (sheet) =>
      AutoMovieArchetypeScenicStandard.create({
        location: { file: FILE, line: 146, column: 7 },
        ...TEXTILE_INPUTS.standard,
        kind: "banner",
        sheet,
      }),
    parts: ["panel"],
    along: "y",
    held: ["seam"],
  },
  "watch strap": {
    create: (sheet) =>
      AutoMovieArchetypeWatch.create({
        location: { file: FILE, line: 191, column: 7 },
        ...WATCH,
        sheet,
      }),
    parts: ["strap"],
    along: "z",
    held: ["wear", "clasp"],
  },
  "medal ribbon": {
    create: (sheet) =>
      AutoMovieArchetypeMedal.create(
        { location: { file: FILE, line: 208, column: 7 }, sheet },
        1,
      ),
    parts: ["ribbon"],
    along: "x",
    held: ["seam"],
  },
  "selfie stick's strap": {
    create: (sheet) =>
      AutoMovieArchetypeSelfieStick.create({
        location: { file: FILE, line: 220, column: 7 },
        ...AutoMovieArchetypeSelfieStick.REFERENCE,
        sheet,
      }),
    parts: ["wristStrap"],
    along: "x",
    held: ["strapSeam"],
  },
  "scarf's ends": {
    create: (sheet) => scarf(sheet),
    parts: ["left-tail", "right-tail"],
    along: "y",
    held: [],
    heldBy: { "left-tail": ["leftRoot"], "right-tail": ["rightRoot"] },
  },
  "swim fin": {
    create: (sheet) =>
      AutoMovieArchetypeSwimFin.create({
        location: { file: FILE, line: 202, column: 7 },
        ...WEARABLE_INPUTS.swimFin,
        sheet,
      }),
    parts: ["blade"],
    along: "z",
    held: ["root"],
  },
  banknote: {
    create: (sheet) =>
      AutoMovieArchetypeBanknote.create({
        location: { file: FILE, line: 82, column: 7 },
        sheet,
      }),
    parts: ["note"],
    along: "x",
    held: ["grip"],
  },
  ...Object.fromEntries(
    (["pleatedSurgical", "cloth", "respirator"] as const).map(
      (kind): [string, ILimpProp] => [
        kind,
        {
          create: (sheet) =>
            AutoMovieArchetypeFaceMask.create({
              location: { file: FILE, line: 85, column: 13 },
              kind,
              ...AutoMovieArchetypeFaceMask.REFERENCE[kind],
              sheet,
            }),
          parts: ["shell"],
          along: "x",
          held: [
            "loopLeftUpper",
            "loopLeftLower",
            "loopRightUpper",
            "loopRightLower",
            "noseBridge",
          ],
        },
      ],
    ),
  ),
};

for (const [name, { create, parts, along, held, heldBy }] of Object.entries(PROPS))
  test(`${name} hangs limp from its rigid parts only when its cloth is measured`, (): void => {
    const read = (sheet: Sheet) => {
      const publication = requireArchetypeFixture(
        compiler.model.compile(create(sheet)),
      );
      return {
        publication,
        yields: requireArchetypeFixture(
          compiler.model.product(publication, { type: "yields" }),
        ),
      };
    };
    assert.deepEqual(read(undefined).yields, {});
    const { publication, yields } = read(SHEET);

    assert.deepEqual(
      yields,
      Object.fromEntries(
        parts.flatMap((part) =>
          publishedParts({ compiler, publication }, part).map((id) => [
            id,
            { type: "sheet", ...SHEET, along, held: heldBy?.[part] ?? held },
          ]),
        ),
      ),
    );
  });
