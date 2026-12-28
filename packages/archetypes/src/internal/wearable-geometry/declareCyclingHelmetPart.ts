import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRoundSection,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeCyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { CYCLING_HELMET_COLORS } from "./CYCLING_HELMET_COLORS";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** A cycling helmet standing on its open rim at `y = 0`, front toward `+Z`. */
export function declareCyclingHelmetPart(
  params: AutoMovieArchetypeCyclingHelmet.IPartParams,
  reference: typeof AutoMovieArchetypeCyclingHelmet.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [
    params.browHeight,
    params.domeHeight,
    params.browShare,
    params.domeShare,
    params.topShare,
  ]);
  const colors = { ...CYCLING_HELMET_COLORS, ...params.colors };
  const { width, height, depth, thickness, holdShare } = size;
  const browHeight: Measure = params.browHeight ?? times(0.55, height);
  const domeHeight: Measure = params.domeHeight ?? less(height, thickness);
  const browShare: Measure = params.browShare ?? 0.86;
  const domeShare: Measure = params.domeShare ?? 0.55;
  const topShare: Measure = params.topShare ?? 0.12;

  const ring = (
    y: Measure,
    share: Measure,
    inner: boolean,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelRoundSection, string> => {
    const r = (span: Measure): Measure => {
      const outside: Measure = times(0.5, times(share, span));
      return inner ? less(outside, thickness) : outside;
    };
    return { y, radius: { x: r(width), z: r(depth) } };
  };

  const holdY: Measure = times(holdShare, height);
  const gripX: Measure = times(0.5, times(browShare, width));

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        shell: {
          shape: {
            type: "loft",
            outer: [ring(domeHeight, domeShare, false), ring(height, topShare, false)],
          },
          matter: "plastic",
          volume: product<string>(Math.PI, 0.25, width, depth, less(height, domeHeight), 0.4),
          color: colors.shell,
        },
        "shell-wall": {
          shape: {
            type: "loft",
            outer: [
              ring(0, 1, false),
              ring(browHeight, browShare, false),
              ring(domeHeight, domeShare, false),
            ],
            inner: [
              ring(0, 1, true),
              ring(browHeight, browShare, true),
              ring(domeHeight, domeShare, true),
            ],
            closed: true,
          },
          matter: "plastic",
          volume: product<string>(Math.PI, 0.5, width, thickness, domeHeight),
          color: colors.shell,
        },
      },
      FITTING_DETAILS.cyclingHelmet,
    ),
    sites: {
      grip: {
        at: [times(-1, gripX), holdY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: thickness, radius: times(0.5, thickness) },
        matter: "plastic",
      },
      supportGrip: {
        at: [gripX, holdY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: thickness, radius: times(0.5, thickness) },
        matter: "plastic",
      },
      wear: {
        at: [0, domeHeight, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  });
}
