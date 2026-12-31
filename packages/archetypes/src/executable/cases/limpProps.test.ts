import type { IAutoMovieModelDeclaration, IAutoMoviePartModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBag } from "../../templates/props/AutoMovieArchetypeBag";
import { AutoMovieArchetypeZipperPouch } from "../../templates/props/AutoMovieArchetypeZipperPouch";
import { AutoMovieArchetypeAccessoryWearable } from "../../templates/props/AutoMovieArchetypeAccessoryWearable";
import { AutoMovieArchetypeBanknote } from "../../templates/props/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeFaceMask } from "../../templates/props/AutoMovieArchetypeFaceMask";
import { AutoMovieArchetypeMedal } from "../../templates/props/AutoMovieArchetypeMedal";
import { AutoMovieArchetypeNecktie } from "../../templates/props/AutoMovieArchetypeNecktie";
import { AutoMovieArchetypePalette } from "../../templates/props/AutoMovieArchetypePalette";
import { AutoMovieArchetypePaper } from "../../templates/props/AutoMovieArchetypePaper";
import { AutoMovieArchetypePlayingCard } from "../../templates/props/AutoMovieArchetypePlayingCard";
import { AutoMovieArchetypeScarf } from "../../templates/props/AutoMovieArchetypeScarf";
import { AutoMovieArchetypeScenicParadeBanner } from "../../templates/props/AutoMovieArchetypeScenicParadeBanner";
import { AutoMovieArchetypeScenicStandard } from "../../templates/props/AutoMovieArchetypeScenicStandard";
import { AutoMovieArchetypeSelfieStick } from "../../templates/props/AutoMovieArchetypeSelfieStick";
import { AutoMovieArchetypeSwimFin } from "../../templates/props/AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeBlanket } from "../../templates/props/AutoMovieArchetypeBlanket";
import { AutoMovieArchetypeCleaning } from "../../templates/props/AutoMovieArchetypeCleaning";
import { AutoMovieArchetypeHandkerchief } from "../../templates/props/AutoMovieArchetypeHandkerchief";
import { AutoMovieArchetypeTissue } from "../../templates/props/household/AutoMovieArchetypeTissue";
import { AutoMovieArchetypeTissueBox } from "../../templates/props/household/AutoMovieArchetypeTissueBox";
import { AutoMovieArchetypeWatch } from "../../internal/models/props/instrument/AutoMovieArchetypeWatch";
import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { CONTAINER_INPUTS } from "./internal/CONTAINER_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { TABLETOP_INPUTS } from "./internal/TABLETOP_INPUTS";
import { TEXTILE_INPUTS } from "./internal/TEXTILE_INPUTS";
import { WEARABLE_INPUTS } from "./internal/WEARABLE_INPUTS";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { publishedParts } from "./internal/publishedParts";
import { asPartCase } from "./internal/asPartCase";

/** Authored values: no cloth was measured. */
const SHEET = {
  fabric: { bending: 2e-5, warp: 4000, weft: 3000 },
  source: "Authored for this test.",
} as const;

/** A watch lying with its strap straight. */
const WATCH = { depth: 0.22, thickness: 0.002, strapWidth: 0.018 } as const;

type Sheet = typeof SHEET | undefined;

const scarf = (sheet: Sheet): IAutoMoviePartModel =>
  asPartCase("case", AutoMovieArchetypeScarf.part({
    ...AutoMovieArchetypeScarf.REFERENCE.singleLoop,
    sheet,
  }));

interface ILimpProp {
  create: (sheet: Sheet) => IAutoMovieModelDeclaration | IAutoMoviePartModel;
  parts: readonly string[];
  along: "x" | "y" | "z";
  held: readonly string[];

  /** The seams of one part alone, where each hangs from its own. */
  heldBy?: Readonly<Record<string, readonly string[]>>;

  /** Rigid parts carried on the sheet. */
  carries?: readonly string[];
}

const PROPS: Readonly<Record<string, ILimpProp>> = {
  tote: {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeBag.part({
        ...CONTAINER_INPUTS.bag.tote,
        kg: CONTAINER_INPUTS.bag.tote.mass,
        sheet,
      })),
    parts: ["wall-back", "wall-front", "wall-left", "wall-right"],
    along: "y",
    held: ["leftHandleFoot", "rightHandleFoot", "leftStrapFoot", "rightStrapFoot", "inside"],
  },
  necktie: {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeNecktie.part({
        kind: "necktie",
        ...AutoMovieArchetypeNecktie.REFERENCE.necktie,
        kg: AutoMovieArchetypeNecktie.REFERENCE.necktie.mass,
        sheet,
      })),
    parts: ["tail", "wideBlade"],
    along: "y",
    held: ["knot"],
  },
  bowtie: {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeNecktie.part({
        kind: "bowtie",
        ...AutoMovieArchetypeNecktie.REFERENCE.bowtie,
        kg: AutoMovieArchetypeNecktie.REFERENCE.bowtie.mass,
        sheet,
      })),
    parts: ["leftWing", "rightWing"],
    along: "x",
    held: ["knot"],
  },
  belt: {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeAccessoryWearable.part({
        ...AutoMovieArchetypeAccessoryWearable.REFERENCE,
        kg: AutoMovieArchetypeAccessoryWearable.REFERENCE.mass,
        sheet,
      })),
    parts: ["strap"],
    along: "x",
    held: ["buckle"],
  },
  tissue: {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeTissue.part({
        ...CARE_INPUTS.tissue,
        kg: CARE_INPUTS.tissue.mass,
        sheet,
      })),
    parts: ["sheet"],
    along: "z",
    held: ["grip"],
  },
  "cleaning cloth": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeCleaning.part(
        {
          kind: "cloth",
          sheet,
        }), { seed: 1 }),
    parts: ["cloth"],
    along: "z",
    held: ["grip"],
  },
  "playing card": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypePlayingCard.part({
        ...TABLETOP_INPUTS.card,
        kg: TABLETOP_INPUTS.card.mass,
        sheet,
      })),
    parts: ["card"],
    along: "z",
    held: ["grip"],
  },
  ...Object.fromEntries(
    (["cloth", "ribbon"] as const).map((kind): [string, ILimpProp] => [
      `sewn ${kind}`,
      {
        create: (sheet) =>
          asPartCase("case", AutoMovieArchetypePalette.part({
            kind,
            sheet,
          })),
        parts: ["board"],
        along: "x",
        held: ["grip"],
      },
    ]),
  ),
  "zipper pouch": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeZipperPouch.part({
        sheet,
      })),
    parts: ["wall--1", "end--1", "wall-1", "end-1"],
    along: "y",
    held: ["mouth--1", "mouth-1", "mouth-end--1", "mouth-end-1", "rest"],
  },
  "paper sheet": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypePaper.part({
        ...STATIONERY_INPUTS.paper,
        kg: STATIONERY_INPUTS.paper.mass,
        format: "sheet",
        sheet,
      })),
    parts: ["sheet"],
    along: "z",
    held: ["grip"],
  },
  "parade banner": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeScenicParadeBanner.part({
        ...TEXTILE_INPUTS.parade,
        kg: TEXTILE_INPUTS.parade.mass,
        sheet,
      })),
    parts: ["panel"],
    along: "x",
    held: ["leftSeam", "rightSeam"],
  },
  "blanket": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeBlanket.part({
        ...AutoMovieArchetypeBlanket.REFERENCE.throw,
        kind: "throw",
        sheet,
      })),
    parts: ["panel"],
    along: "z",
    held: ["topEdge"],
  },
  "opened handkerchief": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeHandkerchief.part({
        ...AutoMovieArchetypeHandkerchief.REFERENCE,
        sheet,
      })),
    parts: ["panel"],
    along: "z",
    held: ["middlePinch"],
  },
  "tissue out of its box": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeTissueBox.part({
        kind: "cube",
        ...AutoMovieArchetypeTissueBox.REFERENCE.cube,
        kg: AutoMovieArchetypeTissueBox.REFERENCE.cube.mass,
        sheet,
      })),
    parts: ["tissueFan"],
    along: "y",
    held: ["tissueRoot"],
  },
  "standard's banner": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeScenicStandard.part({
        ...TEXTILE_INPUTS.standard,
        kg: TEXTILE_INPUTS.standard.mass,
        kind: "banner",
        sheet,
      })),
    parts: ["panel"],
    along: "y",
    held: ["seam"],
  },
  "watch strap": {
    create: (sheet) =>
      AutoMovieArchetypeWatch.create({
        ...WATCH,
        sheet,
      }),
    parts: ["strap"],
    along: "z",
    held: ["wear", "clasp"],
  },
  "medal ribbon": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeMedal.part(
        { sheet }), { seed: 1 }),
    parts: ["ribbon"],
    along: "x",
    held: ["seam"],
  },
  "selfie stick's strap": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeSelfieStick.part({
        ...AutoMovieArchetypeSelfieStick.REFERENCE,
        kg: AutoMovieArchetypeSelfieStick.REFERENCE.mass,
        sheet,
      })),
    parts: ["wristStrap"],
    along: "x",
    held: ["strapSeam"],
  },
  "flat scarf": {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeScarf.part({
        ...AutoMovieArchetypeScarf.REFERENCE.flat,
        sheet,
      })),
    parts: ["panel"],
    along: "z",
    held: ["wear"],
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
      asPartCase("case", AutoMovieArchetypeSwimFin.part({
        ...WEARABLE_INPUTS.swimFin,
        kg: WEARABLE_INPUTS.swimFin.mass,
        sheet,
      })),
    parts: ["blade"],
    along: "z",
    held: ["root"],
  },
  banknote: {
    create: (sheet) =>
      asPartCase("case", AutoMovieArchetypeBanknote.part({
        sheet,
      })),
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
            asPartCase("case", AutoMovieArchetypeFaceMask.part({
              kind,
              ...AutoMovieArchetypeFaceMask.REFERENCE[kind],
              kg: AutoMovieArchetypeFaceMask.REFERENCE[kind].mass,
              sheet,
            })),
          parts: ["shell"],
          along: "x",
          held: [
            "leftLoopUpper",
            "leftLoopLower",
            "rightLoopUpper",
            "rightLoopLower",
            "noseBridge",
          ],
          ...(kind === "pleatedSurgical"
            ? {
                carries: ["pleatLower", "pleatMiddle", "pleatUpper"].flatMap(
                  (pleat) => [1, 2, 3].map((bar) => `${pleat}-${bar}`),
                ),
              }
            : {}),
        },
      ],
    ),
  ),
};

for (const [name, { create, parts, along, held, heldBy, carries }] of Object.entries(PROPS))
  test(`${name} hangs limp from its rigid parts only when its cloth is measured`, (): void => {
    const read = (sheet: Sheet) => {
      const publication = requireArchetypeFixture(
        archetypeFamilyCompiler.model.compile(create(sheet)),
      );
      return {
        publication,
        yields: requireArchetypeFixture(
          archetypeFamilyCompiler.model.product(publication, { type: "yields" }),
        ),
      };
    };
    assert.deepEqual(read(undefined).yields, {});
    const { publication, yields } = read(SHEET);

    assert.deepEqual(
      yields,
      Object.fromEntries(
        parts.flatMap((part) =>
          publishedParts({ compiler: archetypeFamilyCompiler, publication }, part).map((id) => [
            id,
            {
              type: "sheet",
              ...SHEET,
              along,
              held: heldBy?.[part] ?? held,
              ...(carries === undefined ? {} : { carries }),
            },
          ]),
        ),
      ),
    );
  });
