import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { withReference } from "../authored-measures/withReference";
import { MAGAZINE_BANDS } from "./MAGAZINE_BANDS";
import { BOX } from "./BOX";
import { LOADED } from "./LOADED";
import { MAGAZINE_LAWS } from "./MAGAZINE_LAWS";
import { MAGAZINE_REFERENCE } from "./MAGAZINE_REFERENCE";
import { MAGAZINE_ROUND } from "./MAGAZINE_ROUND";
import { MAGAZINE_UNITS } from "./MAGAZINE_UNITS";
import { declareMagazine } from "./declareMagazine";

type Dimension = AutoMovieArchetypeMagazine.Dimension;

/** Declare a pistol's or a rifle's box magazine for the screen. */
export function createMagazineArchetype(
  params: AutoMovieArchetypeMagazine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMagazine.Affordance, Dimension> {
  const { kind, loaded = false } = params;
  const { rounds, ...display } = MAGAZINE_ROUND[kind];
  const { colors: _colors, build: _build, ...fixed } = params;
  const choice = (
    name: AutoMovieArchetypeMagazine.Kind,
  ): ReturnType<typeof specimenChoice<Dimension>> =>
    specimenChoice<Dimension>(
      name === kind ? params.model : undefined,
      MAGAZINE_BANDS[name],
      MAGAZINE_UNITS,
    );
  return declareMagazine(
    withReference<Dimension>(
      {
        family: "magazine",
        units: MAGAZINE_UNITS,
        seed,
        fixed,
        laws: {
          ...MAGAZINE_LAWS.box,
          ...(loaded ? { ...MAGAZINE_LAWS.round, rounds } : {}),
        },
        limits: {
          upperCurve: {
            required: true,
            minimum: 0,
            maximum: "curve",
            unit: "m",
            source: "The upper half bends by a part of the curve.",
          },
          ...(loaded
            ? {
                rounds: authoredLimit<Dimension>("kg", "The rounds have a mass."),
                tipDiameter: {
                  required: true,
                  minimum: 0,
                  maximum: "roundDiameter",
                  open: "minimum",
                  unit: "m",
                  source: "A round narrows to its point.",
                },
              }
            : {}),
          curve: {
            required: true,
            minimum: 0,
            maximum: null,
            unit: "m",
            source: "A magazine is straight or bends forward to its base.",
          },
        },
        constraints: loaded ? [...BOX, ...LOADED] : BOX,
        choices: {
          kind: {
            value: kind,
            options: {
              pistol: { choices: { model: choice("pistol") } },
              rifle: { choices: { model: choice("rifle") } },
            },
          },
          // An empty magazine reports the size and mass of a round.
          ...(loaded
            ? {}
            : {
                load: {
                  value: "empty",
                  options: {
                    empty: {},
                    full: {
                      limits: authoredLimits<Dimension>(MAGAZINE_UNITS, {
                        roundDiameter: "A round has a diameter.",
                        roundLength: "A round has a length.",
                        noseLength: "A round has a nose.",
                        tipDiameter: "A round has a point.",
                        rounds: "The rounds have a mass.",
                      }),
                    },
                  },
                },
              }),
        },
      },
      { ...MAGAZINE_REFERENCE[kind], ...(loaded ? display : {}) },
    ),
    params,
  );
}
