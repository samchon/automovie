import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageAtlatl } from "../../models/props/equipment/AutoMovieArchetypeStageAtlatl";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { ATLATL_SPUR } from "../hand-tool-geometry/ATLATL_SPUR";
import { STAGE_ATLATL_BUILD } from "../hand-tool-geometry/STAGE_ATLATL_BUILD";
import { STAGE_ATLATL_COLORS } from "../hand-tool-geometry/STAGE_ATLATL_COLORS";
import { THROWERS_BANDS } from "../handheld-accessories/THROWERS_BANDS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { tilted } from "../object-parts/tilted";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A flat Basketmaker spear-thrower standing along `+Y` with its spur near the top. */
export function declareStageAtlatlPart(
  params: AutoMovieArchetypeStageAtlatl.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      length: publishedSize(THROWERS_BANDS.atlatl.length!),
      width: publishedSize(THROWERS_BANDS.atlatl.width!),
      spurSetback: publishedSize(THROWERS_BANDS.atlatl.spurSetback!),
      gripSetback: publishedSize(THROWERS_BANDS.atlatl.gripSetback!),
      thickness: 0.012,
      spurRise: ATLATL_SPUR.spurRise,
      spurLength: ATLATL_SPUR.spurLength,
      spurWidth: ATLATL_SPUR.spurWidth,
      mass: 0.2,
    },
    params,
    [params.build],
  );
  const build = { ...STAGE_ATLATL_BUILD, ...params.build };
  const colors = { ...STAGE_ATLATL_COLORS, ...params.colors };
  const { length, width, thickness, gripSetback, spurSetback, spurRise, spurLength, spurWidth } =
    size;
  const waist: Measure = times(build.point, spurLength);
  const spurY: Measure = less(length, spurSetback);
  const halfT: Measure = times(0.5, thickness);

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        shaft: boxPiece([width, length, thickness], {
          matter: "wood",
          color: colors.shaft,
          at: [0, times(0.5, length), 0],
        }),
        spur: {
          shape: {
            type: "extrusion",
            depth: spurWidth,
            outer: [
              { x: 0, y: waist },
              { x: spurRise, y: 0 },
              { x: spurRise, y: waist },
              { x: 0, y: spurLength },
            ],
          },
          matter: "wood",
          volume: product<string>(spurRise, spurLength, spurWidth, 0.5),
          color: colors.spur,
          at: [0, spurY, halfT],
          turn: tilted("y", -90),
        },
      },
      PROP_DETAILS.atlatl,
    ),
    sites: {
      grip: {
        at: [0, times(0.5, gripSetback), 0],
        turn: OBJECT_TURNS.UPRIGHT_FACING_NEG_Z,
        surface: { type: "span", length: gripSetback, radius: halfT },
        matter: "wood",
      },
      spur: {
        at: [0, spurY, plus(halfT, spurRise)],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "wood",
      },
    },
  });
}
