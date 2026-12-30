import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { dressModel } from "../detail-forms/dressModel";
import { CANNON_PIECES_DRESS } from "../firearm-geometry/CANNON_PIECES_DRESS";
import { declareFieldGun } from "../firearm-geometry/declareFieldGun";
import { declareMortar } from "../firearm-geometry/declareMortar";
import { declareNavalGun } from "../firearm-geometry/declareNavalGun";
import { declareSwivelGun } from "../firearm-geometry/declareSwivelGun";
import { drawCannonPieces } from "../firearm-geometry/drawCannonPieces";
import { CANNON_BANDS } from "./CANNON_BANDS";
import { CANNON_COLORS } from "./CANNON_COLORS";
import { CANNON_MASSES } from "./CANNON_MASSES";
import { CANNON_MODELS } from "./CANNON_MODELS";
import { CANNON_UNITS } from "./CANNON_UNITS";

/**
 * Declare a field gun, a naval gun, a mortar or a swivel gun. A mortar is one
 * of the manual's two, piece and bed.
 */
export function createCannonArchetype(
  { detail, ...params }: AutoMovieArchetypeCannon.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const { siege10, coehorn24 } = CANNON_MODELS.mortar;
  const bedded = ({ mass, ...figures }: typeof siege10 | typeof coehorn24) => ({
    figures, laws: { mass },
  });
  const sizes = (kind: "fieldGun" | "navalGun"): IAutoMovieModelChoice<Dimension> => {
    // A published value would take precedence over the component law.
    const { mass: _catalogueTotal, ...dimensions } = CANNON_BANDS[kind];
    const choice = specimenChoice<Dimension>(
      params.sizes, dimensions, CANNON_UNITS,
      undefined, { choices: {}, fixes: ["mass"] },
    );
    return {
      ...choice,
      options: {
        ...choice.options,
        published: { ...choice.options.published, laws: { mass: CANNON_MASSES[kind] } },
      },
    };
  };

  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "cannon",
    units: CANNON_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          fieldGun: {
            choices: {
              sizes: sizes("fieldGun"),
            },
            limits: {
              recoil: authoredLimit("m", "Author-supplied field gun recoil run"),
            },
          },
          navalGun: {
            choices: {
              sizes: sizes("navalGun"),
            },
            limits: {
              frontWheelDiameter: authoredLimit(
                "m",
                "Author-supplied naval carriage fore truck diameter",
              ),
              wheelDiameter: authoredLimit(
                "m",
                "Author-supplied naval carriage hind truck diameter",
              ),
              recoil: authoredLimit("m", "Author-supplied naval gun recoil run"),
            },
          },
          mortar: {
            choices: {
              sizes: specimenChoice<Dimension>(
                params.sizes,
                {},
                CANNON_UNITS,
                undefined,
                {
                  choices: {
                    model: {
                      value: params.model,
                      options: {
                        siege10: bedded(siege10),
                        coehorn24: bedded(coehorn24),
                      },
                    },
                  },
                  fixes: ["bore", "length", "bedLength", "bedWidth", "mass"],
                },
              ),
            },
          },
          swivelGun: {
            choices: {
              sizes: specimenChoice(
                params.sizes,
                CANNON_BANDS.swivelGun,
                CANNON_UNITS,
              ),
            },
            limits: {
              length: authoredLimit(
                "m",
                "Author-supplied swivel gun tube length",
              ),
              mass: authoredLimit("kg", "Author-supplied swivel gun mass"),
            },
          },
        },
      },
    },
  };

  const { location, id } = params;
  const colors = { ...CANNON_COLORS[params.kind], ...params.colors };
  if (params.kind === "fieldGun")
    return declareFieldGun({ ...params, detail }, draw, colors);
  const model = params.kind === "navalGun"
    ? declareNavalGun(location, id, draw, colors, params.build)
    : params.kind === "mortar"
      ? declareMortar(location, id, draw, colors, params.build)
      : declareSwivelGun(location, id, draw, colors, params.build);
  return dressModel(model, detail, CANNON_PIECES_DRESS, () =>
    drawCannonPieces(params),
  );
}

type Dimension = AutoMovieArchetypeCannon.Dimension;
