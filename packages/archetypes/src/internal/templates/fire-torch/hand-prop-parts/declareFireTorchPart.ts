import { FIRE_TORCH_REFERENCE } from "./FIRE_TORCH_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFireTorch } from "../../../../templates/props/AutoMovieArchetypeFireTorch";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { HAND_LIGHT_DRESSES } from "../practical-lighting/HAND_LIGHT_DRESSES";
import { LIGHT_COLORS } from "../practical-lighting/LIGHT_COLORS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Density of pitch-soaked cloth wound on a wooden head, kg/m³, by the reference torch. */
const HEAD_DENSITY: number = 340;

/**
 * A period torch upright on the origin along `+Y`, its wrapped burning head on top of its shaft.
 */
export function declareFireTorchPart(
  params: AutoMovieArchetypeFireTorch.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeFireTorch.REFERENCE = FIRE_TORCH_REFERENCE;
  const { size, kg } = ownSizes(reference, params, [params.headLength]);
  const { length, diameter, headDiameter } = size;
  const headLength: Measure = params.headLength ?? headDiameter;
  const held: Measure = less(length, headLength);
  const shaftRadius: Measure = times(0.5, diameter);
  const headRadius: Measure = times(0.5, headDiameter);
  const colors = { ...LIGHT_COLORS.fireTorch, ...params.colors };
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        shaft: rodPiece(shaftRadius, held, {
          matter: "wood",
          color: colors.shaft,
          at: [0, times(0.5, held), 0],
        }),
        head: rodPiece(headRadius, headLength, {
          matter: "fabric",
          kgPerM3: HEAD_DENSITY,
          color: colors.head,
          at: [0, plus(held, times(0.5, headLength)), 0],
        }),
      },
      HAND_LIGHT_DRESSES.fireTorch,
    ),
    sites: {
      grip: bodyGrip([0, times(0.5, held), 0], "y-z", held, shaftRadius, {
        matter: "wood",
      }),
      light: {
        at: [0, length, 0],
        surface: { type: "round", radius: headRadius },
      },
    },
  });
}
