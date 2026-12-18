import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { declareFieldGun } from "../firearm-geometry/declareFieldGun";
import { declareMortar } from "../firearm-geometry/declareMortar";
import { declareNavalGun } from "../firearm-geometry/declareNavalGun";
import { declareSwivelGun } from "../firearm-geometry/declareSwivelGun";
import { CANNON_BANDS } from "./CANNON_BANDS";
import { CANNON_MODELS } from "./CANNON_MODELS";
import { CANNON_UNITS } from "./CANNON_UNITS";

/**
 * Draw and compile a field gun, a naval gun, a mortar or a swivel gun. A mortar
 * is one of the manual's two, piece and bed.
 */
export function createCannonArchetype(
  params: AutoMovieArchetypeCannon.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCannon.Affordance,
  AutoMovieArchetypeCannon.Dimension
> {
  const { siege10, coehorn24 } = CANNON_MODELS.mortar!;
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "cannon",
    units: CANNON_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          fieldGun: { bands: CANNON_BANDS.fieldGun },
          navalGun: { bands: CANNON_BANDS.navalGun },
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
          swivelGun: { bands: CANNON_BANDS.swivelGun },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const declare: Readonly<
    Record<
      AutoMovieArchetypeCannon.Kind,
      (
        dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeCannon.Dimension>,
        id: string | undefined,
      ) => IAutoMovieModelDeclaration<
        AutoMovieArchetypeCannon.Affordance,
        AutoMovieArchetypeCannon.Dimension
      >
    >
  > = {
    fieldGun: declareFieldGun,
    navalGun: declareNavalGun,
    mortar: declareMortar,
    swivelGun: declareSwivelGun,
  };
  return AutoMovieArchetype.compile(
    declare[params.kind](dimensions.value, params.id),
  );
}
