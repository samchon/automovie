import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SPORT_INPUTS } from "../../../executable/cases/internal/SPORT_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeKendoDo } from "./AutoMovieArchetypeKendoDo";
import { AutoMovieArchetypeKendoKote } from "./AutoMovieArchetypeKendoKote";
import { AutoMovieArchetypeKendoMen } from "./AutoMovieArchetypeKendoMen";
import { AutoMovieArchetypeKendoTare } from "./AutoMovieArchetypeKendoTare";

type Padding = Omit<IAutoMovieModelYieldSqueeze, "type">;

/** Authored indentation readings: no kendo padding was measured. */
const PADDING: Padding = {
  area: 0.005,
  readings: [
    { load: 50, depth: 0.004 },
    { load: 200, depth: 0.01 },
  ],
  greatest: 0.014,
  source: "Authored for this test.",
};

interface IKendoCase {
  readonly create: (padding?: Padding) => IAutoMovieModelDeclaration;
  readonly padded: readonly string[];
}

const PIECES: Readonly<Record<string, IKendoCase>> = {
  kendoDo: {
    create: (padding) => AutoMovieArchetypeKendoDo.create({ ...SPORT_INPUTS.do, padding }),
    padded: ["chest"],
  },
  kendoTare: {
    create: (padding) => AutoMovieArchetypeKendoTare.create({ ...SPORT_INPUTS.tare, padding }),
    padded: [
      "belt",
      "beltLeft",
      "beltRight",
      "leftFlap",
      "middleFlap",
      "rightFlap",
      "rearLeftFlap",
      "rearRightFlap",
    ],
  },
  kendoKote: {
    create: (padding) => AutoMovieArchetypeKendoKote.create({ ...SPORT_INPUTS.kote, padding }),
    padded: ["cuff", "palm", "mitten", "tip", "thumb", "thumbTip"],
  },
  kendoMen: {
    create: (padding) => AutoMovieArchetypeKendoMen.create({ ...SPORT_INPUTS.men, padding }),
    padded: ["shell", "shoulderLeft", "shoulderRight", "throatFlap"],
  },
};

describe("kendo armour padding", (): void => {
  for (const [name, { create, padded }] of Object.entries(PIECES)) {
    test(`${name} yields on its padded parts only when padding is stated`, (): void => {
      const plain = requireArchetypeFixture(compiler.model.compile(create(undefined)));
      assert.deepEqual(
        requireArchetypeFixture(compiler.model.product(plain, { type: "yields" })),
        {},
      );

      const cushioned = requireArchetypeFixture(compiler.model.compile(create(PADDING)));
      const yields = requireArchetypeFixture(
        compiler.model.product(cushioned, { type: "yields" }),
      );
      assert.deepEqual(
        yields,
        Object.fromEntries(
          padded.flatMap((part) =>
            publishedParts({ compiler, publication: cushioned }, part).map((id) => [
              id,
              { type: "squeeze", ...PADDING },
            ]),
          ),
        ),
      );
    });
  }
});
