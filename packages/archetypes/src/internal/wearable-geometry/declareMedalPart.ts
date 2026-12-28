import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMedal } from "../../models/props/equipment/AutoMovieArchetypeMedal";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { MEDAL_BANDS } from "./MEDAL_BANDS";
import { MEDAL_COLORS } from "./MEDAL_COLORS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A medal hanging along `-Y` from the top of its closed ribbon loop at the origin. */
export function declareMedalPart(
  params: AutoMovieArchetypeMedal.IPartParams,
  reference: typeof AutoMovieArchetypeMedal.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      diameter: publishedSize(MEDAL_BANDS.diameter),
      ribbon: publishedSize(MEDAL_BANDS.ribbon),
      mass: publishedSize(MEDAL_BANDS.mass),
      ...reference,
    },
    params,
  );
  const colors = { ...MEDAL_COLORS, ...params.colors };
  const {
    diameter,
    ribbon,
    ribbonWidth,
    ribbonThickness,
    slack,
    thickness,
    holdHeight,
  } = size;

  const radius: Measure = times(0.5, diameter);
  const foot: Measure = times(-1, ribbon);
  const outer = {
    x: times(0.5, ribbon),
    z: plus(times(0.5, slack), ribbonThickness),
  };
  const inner = {
    x: less(outer.x, ribbonThickness),
    z: times(0.5, slack),
  };
  const middleY: Measure = less(foot, radius);

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        ribbon: {
          shape: {
            type: "loft",
            closed: true,
            outer: [
              { y: 0, radius: outer },
              { y: ribbonWidth, radius: outer },
            ],
            inner: [
              { y: 0, radius: inner },
              { y: ribbonWidth, radius: inner },
            ],
          },
          matter: "fabric",
          kgPerM3: MATERIAL_DENSITIES.polyester,
          volume: product<string>(2, ribbon, ribbonWidth, ribbonThickness),
          color: colors.ribbon,
          at: [times(0.5, ribbonWidth), times(0.5, foot), 0],
          turn: tilted("z", 90),
          ...(params.sheet !== undefined
            ? { yields: { type: "sheet", along: "x", ...params.sheet } }
            : {}),
        },
        disc: rodPiece(radius, thickness, {
          matter: "steel",
          kgPerM3: MATERIAL_DENSITIES.steel,
          color: colors.disc,
          at: [0, middleY, 0],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
      },
      PROP_DETAILS.medal,
    ),
    sites: {
      grip: {
        at: [0, plus(foot, holdHeight), 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: ribbonWidth, radius: outer.z },
        matter: "fabric",
      },
      wear: {
        at: [0, middleY, times(-0.5, thickness)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "round", radius },
        matter: "steel",
      },
      nape: {
        at: [0, times(-1, ribbonThickness), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "fabric",
      },
      seam: {
        at: [0, foot, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "fabric",
      },
    },
  });
}
