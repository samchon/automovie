import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { declareFieldGun } from "../firearm-geometry/declareFieldGun";
import { declareMortar } from "../firearm-geometry/declareMortar";
import { declareNavalGun } from "../firearm-geometry/declareNavalGun";
import { declareSwivelGun } from "../firearm-geometry/declareSwivelGun";
import { CANNON_BANDS } from "./CANNON_BANDS";
import { CANNON_MODELS } from "./CANNON_MODELS";
import { CANNON_UNITS } from "./CANNON_UNITS";

type Dimension = AutoMovieArchetypeCannon.Dimension;

/**
 * Declare a field gun, a naval gun, a mortar or a swivel gun. A mortar is one
 * of the manual's two, piece and bed.
 */
export function createCannonArchetype(
  params: AutoMovieArchetypeCannon.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const { siege10, coehorn24 } = CANNON_MODELS.mortar!;
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.length !== undefined) fixed.length = params.length;
  if (params.trunnionHeight !== undefined)
    fixed.trunnionHeight = params.trunnionHeight;
  if (params.wheelDiameter !== undefined)
    fixed.wheelDiameter = params.wheelDiameter;
  if (params.track !== undefined) fixed.track = params.track;
  if (params.recoil !== undefined) fixed.recoil = params.recoil;
  if (params.ball !== undefined) fixed.ball = params.ball;
  if (params.bore !== undefined) fixed.bore = params.bore;
  if (params.frontWheelDiameter !== undefined)
    fixed.frontWheelDiameter = params.frontWheelDiameter;
  if (params.bedLength !== undefined) fixed.bedLength = params.bedLength;
  if (params.bedWidth !== undefined) fixed.bedWidth = params.bedWidth;
  if (params.mass !== undefined) fixed.mass = params.mass;

  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "cannon",
    units: CANNON_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          fieldGun: {
            bands: CANNON_BANDS.fieldGun,
            limits: {
              recoil: authoredLimit("m", "Author-supplied field gun recoil run"),
            },
          },
          navalGun: {
            bands: CANNON_BANDS.navalGun,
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
              model: {
                value: params.model,
                options: {
                  siege10: { figures: siege10 },
                  coehorn24: { figures: coehorn24 },
                },
              },
            },
          },
          swivelGun: {
            bands: CANNON_BANDS.swivelGun,
            limits: {
              length: authoredLimit("m", "Author-supplied swivel gun tube length"),
              mass: authoredLimit("kg", "Author-supplied swivel gun mass"),
            },
          },
        },
      },
    },
  };

  const declare: Readonly<
    Record<
      AutoMovieArchetypeCannon.Kind,
      (
        location: IAutoMovieCompilerLocation,
        id: string | undefined,
        draw: IAutoMovieModelDraw<Dimension>,
      ) => IAutoMovieModelDeclaration<
        AutoMovieArchetypeCannon.Affordance,
        Dimension
      >
    >
  > = {
    fieldGun: declareFieldGun,
    navalGun: declareNavalGun,
    mortar: declareMortar,
    swivelGun: declareSwivelGun,
  };
  return declare[params.kind](params.location, params.id, draw);
}
