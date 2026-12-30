import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCymbal } from "../../models/music/AutoMovieArchetypeCymbal";
import { MEASURE } from "../authored-measures/MEASURE";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { CYMBAL_DEFAULTS } from "../percussion-geometry/CYMBAL_DEFAULTS";
import { CYMBAL_DRESS } from "../percussion-geometry/CYMBAL_DRESS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { standLegs } from "./standLegs";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * The plate and its bell: bronze that thins to its edge and is hollow under the bell, declared
 * as full discs, an estimate, kg/m³.
 */
const BRONZE = { matter: "steel", kgPerM3: 2350 } as const;

/**
 * The mast and the legs: steel tubes, declared as full rods, kg/m³. With this density the
 * reference cymbal has its reference mass.
 */
const TUBES = { matter: "steel", kgPerM3: 3940 } as const;

/** A cymbal that rocks on the felt of a straight tripod stand, one leg toward `+Z`. */
export function declareCymbalPart(
  params: AutoMovieArchetypeCymbal.IPartParams,
  reference: typeof AutoMovieArchetypeCymbal.REFERENCE,
): IAutoMoviePartAssembly {
  const fixed: Record<string, IObjectPart.IPlaced> = {};
  const { size, kg } = ownSizes({ ...reference, ...CYMBAL_DEFAULTS }, params, [params.feltRadius]);
  const { height, thickness, joint, leg, bellRise, mastRadius, felt, tilt } = size;
  const face: Measure = less(height, thickness);
  const mastTop: Measure = less(face, felt);
  const radius: Measure = times(0.5, size.diameter);
  return declareObjectPart({
    kg,
    fixed,
    pieces: dressPieces(
      {
        plate: rodPiece(radius, thickness, {
          ...BRONZE,
          at: [0, plus(face, times(0.5, thickness)), 0],
          on: "tilt",
        }),
        bell: rodPiece(size.bellRadius, bellRise, {
          ...BRONZE,
          at: [0, plus(height, times(0.5, bellRise)), 0],
          on: "tilt",
        }),
        felt: rodPiece(params.feltRadius ?? times(2, mastRadius), felt, {
          matter: "fabric",
          at: [0, plus(mastTop, times(0.5, felt)), 0],
        }),
        mast: rodPiece(mastRadius, less(mastTop, joint), {
          ...TUBES,
          at: [0, times(0.5, plus(joint, mastTop)), 0],
        }),
        ...standLegs(fixed, "mast", {
          at: [0, 0],
          joint,
          reach: size.reach,
          radius: leg,
          headings: [0, 120, 240],
          tube: TUBES,
        }),
      },
      [...CYMBAL_DRESS, [/Leg\d$/, ROUND_DRESSES.legFromFoot]],
    ),
    moves: {
      // A blow on the edge at `-Z` drives that edge down.
      tilt: {
        type: "hinge",
        range: [times(-1, tilt), tilt],
        at: [0, face, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
    },
    sites: {
      edge: {
        at: [0, height, times(-1, radius)],
        surface: { type: "point" },
        matter: "steel",
        on: "tilt",
      },
      bell: {
        at: [0, plus(height, bellRise), 0],
        surface: { type: "point" },
        matter: "steel",
        on: "tilt",
      },
    },
  });
}
