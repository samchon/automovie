import { CYCLING_HELMET_REFERENCE } from "./CYCLING_HELMET_REFERENCE";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRoundSection,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeCyclingHelmet } from "../../../../templates/props/AutoMovieArchetypeCyclingHelmet";
import { MEASURE } from "../authored-measures/MEASURE";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { CYCLING_HELMET_COLORS } from "./CYCLING_HELMET_COLORS";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** A cycling helmet standing on its open rim at `y = 0`, front toward `+Z`. */
export function declareCyclingHelmetPart(
  params: AutoMovieArchetypeCyclingHelmet.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeCyclingHelmet.REFERENCE = CYCLING_HELMET_REFERENCE;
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
  const grip = (sign: 1 | -1): NonNullable<IObjectPart.IPiece["sites"]>[string] => ({
    at: [0, holdY, 0],
    project: { type: "exit", toward: [sign, 0, 0] },
    facing: { out: [sign, 0, 0], along: [0, 1, 0] },
    surface: { type: "span", length: thickness, radius: times(0.5, thickness) },
    matter: "plastic",
  });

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
          color: colors.shell,
        },
        "shell-wall": {
          sites: { grip: grip(-1), supportGrip: grip(1) },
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
          color: colors.shell,
        },
      },
      FITTING_DETAILS.cyclingHelmet,
    ),
    rig: { symmetries: sidesAlike([["supportGrip", "grip"]]) },
    sites: {
      wear: {
        at: [0, domeHeight, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  });
}
