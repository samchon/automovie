import { SCENIC_PARADE_BANNER_REFERENCE } from "./SCENIC_PARADE_BANNER_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeScenicParadeBanner } from "../../../../templates/props/AutoMovieArchetypeScenicParadeBanner";
import { MEASURE } from "../authored-measures/MEASURE";
import { SCENIC_PARADE_BANNER_COLORS } from "../handheld-accessories/SCENIC_PARADE_BANNER_COLORS";
import { SCENIC_POLE_DRESS } from "../handheld-accessories/SCENIC_POLE_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** A two-pole parade banner standing on the origin along `+Y`, its panel facing `+Z`. */
export function declareScenicParadeBannerPart(
  params: AutoMovieArchetypeScenicParadeBanner.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeScenicParadeBanner.REFERENCE = SCENIC_PARADE_BANNER_REFERENCE;
  const { size, kg } = ownSizes(reference, params);
  const { width, panelHeight, depth, poleHeight, poleDiameter } = size;
  const colors = { ...SCENIC_PARADE_BANNER_COLORS, poles: undefined, ...params.colors };
  const radius: Measure = times(0.5, poleDiameter);
  const bare: Measure = less(poleHeight, panelHeight);
  const halfW: Measure = times(0.5, width);
  const panelMidY: Measure = less(poleHeight, times(0.5, panelHeight));
  const back: Measure = times(-0.5, depth);
  const leftSeam: IObjectPart.Point = [times(-1, halfW), panelMidY, radius];
  const rightSeam: IObjectPart.Point = [halfW, panelMidY, radius];
  const limp: boolean = params.sheet !== undefined;

  const pieces: Record<string, IObjectPart.IPiece> = {
    leftPole: rodPiece(radius, poleHeight, {
      matter: "wood",
      ...(colors.poles !== undefined ? { color: colors.poles } : {}),
      at: [times(-1, halfW), times(0.5, poleHeight), 0],
    }),
    rightPole: rodPiece(radius, poleHeight, {
      matter: "wood",
      ...(colors.poles !== undefined ? { color: colors.poles } : {}),
      at: [halfW, times(0.5, poleHeight), 0],
      ...(limp ? { on: "poleGap" } : {}),
    }),
    panel: {
      ...boxPiece([width, panelHeight, depth], {
        matter: "fabric",
        color: colors.panel,
        at: leftSeam,
        mount: [times(-1, halfW), 0, back],
      }),
      sites: {
        face: {
          at: [0, 0, times(0.5, depth)],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          surface: { type: "rectangle", width, depth: panelHeight },
          matter: "fabric",
        },
      },
      ...(params.sheet === undefined ? {} : {
        yields: { type: "sheet", along: "x", ...params.sheet },
        pins: { rightSeam: { own: [halfW, 0, back], at: rightSeam, on: "poleGap" } },
      }),
    },
  };

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, SCENIC_POLE_DRESS),
    ...(limp
      ? {
          moves: {
            poleGap: {
              type: "slide",
              at: [halfW, 0, 0],
              turn: OBJECT_TURNS.Y_TO_NEG_X,
              range: [0, less(width, poleDiameter)],
            },
          },
        }
      : {}),
    sites: {
      leftGrip: bodyGrip([times(-1, halfW), times(0.5, bare), 0], "y-z", bare, radius, {
        matter: "wood",
      }),
      rightGrip: bodyGrip([halfW, times(0.5, bare), 0], "y-z", bare, radius, {
        matter: "wood",
        ...(limp ? { on: "poleGap" } : {}),
      }),
      leftSeam: {
        at: leftSeam,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width: poleDiameter, depth: panelHeight },
        matter: "fabric",
      },
      rightSeam: {
        at: rightSeam,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width: poleDiameter, depth: panelHeight },
        matter: "fabric",
        ...(limp ? { on: "poleGap" } : {}),
      },
    },
  });
}
