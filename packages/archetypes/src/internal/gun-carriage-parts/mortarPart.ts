import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { MEASURE } from "../authored-measures/MEASURE";
import { CANNON_PIECES_DRESS } from "../firearm-geometry/CANNON_PIECES_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { CANNON_COLORS } from "../stage-mechanisms/CANNON_COLORS";
import { CANNON_FIGURES } from "../stage-mechanisms/CANNON_FIGURES";
import { CANNON_MODELS } from "../stage-mechanisms/CANNON_MODELS";
import { CANNON_PIECES_SIZES } from "../stage-mechanisms/CANNON_PIECES_SIZES";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { castTube } from "./castTube";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/** The siege mortar's bed is cast iron and the Coehorn's oak. */
const BEDS = { siege10: "iron", coehorn24: "wood" } as const;

/** A mortar on the ground at the origin under its bed's middle, fixed at its angle toward `+Z`. */
export function mortarPart(
  params: AutoMovieArchetypeCannon.IMortarPartParams,
): IAutoMoviePartAssembly {
  const { model = "siege10" } = params;
  const build = { ...CANNON_PIECES_SIZES, ...params.build };
  const { size, kg } = ownSizes(CANNON_MODELS.mortar[model], params, [params.build]);
  const colors = { ...CANNON_COLORS.mortar, ...params.colors };
  const height: Measure = times(build.bed, size.bedWidth);
  const tube = castTube(
    build,
    {
      length: size.length,
      bore: size.bore,
      middle: [0, 0, 0],
      on: "bearing",
    },
    {
      matter: "iron",
      color: colors.tube,
      ...(kg !== undefined && params.kg === undefined ? { kg: CANNON_FIGURES[model].piece } : {}),
    },
  );
  const matter = BEDS[model];
  return declareObjectPart({
    fixed: {
      bearing: {
        at: [0, plus(height, times(build.mortar, size.bedWidth)), 0],
        turns: [{ axis: "x", degrees: times(-1, build.laid) }],
      },
    },
    ...(kg !== undefined ? { kg } : {}),
    pieces: dressPieces(
      {
        bed: boxPiece([size.bedWidth, height, size.bedLength], {
          matter,
          color: colors[matter],
          at: [0, times(0.5, height), 0],
        }),
        tube: tube.piece,
      },
      CANNON_PIECES_DRESS,
    ),
    sites: tube.sites,
  });
}
