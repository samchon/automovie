import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { STAGE_JACKET_COLORS } from "./STAGE_JACKET_COLORS";
import { STAGE_JACKET_REFERENCE } from "./STAGE_JACKET_REFERENCE";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** An open-front short-sleeve stage jacket centred on its upper back origin, `+Y` up and `+Z` front. */
export function declareStageJacketPart(
  params: AutoMovieArchetypeStageJacket.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      ...STAGE_JACKET_REFERENCE,
      width: 0.39,
      depth: 0.3,
      length: 0.48,
      sleeveWidth: 0.19,
      sleeveLength: 0.04,
      zipTravel: 0.15,
      mass: 0.46,
    },
    params,
    [
      params.frontWidth,
      params.shoulderSeam,
      params.pocketAcross,
      params.pocketWidth,
      params.pocketDrop,
      params.pocketDepth,
    ],
  );
  const colors = { ...STAGE_JACKET_COLORS, ...params.colors };
  const {
    width,
    depth,
    length,
    sleeveWidth,
    sleeveLength,
    zipTravel,
    wall,
    backRoom,
    collarHeight,
    collarDiameter,
    collarLength,
    zipStop,
    pullWidth,
    pullHeight,
    pocketMouth,
    pocketRoom,
    lining,
  } = size;

  const panel: Measure = less(length, sleeveLength);
  const frontWidth: Measure = params.frontWidth ?? times(0.42, width);
  const shoulderSeam: Measure = params.shoulderSeam ?? times(0.4, width);
  const pocketAcross: Measure = params.pocketAcross ?? times(0.15, frontWidth);
  const pocketWidth: Measure = params.pocketWidth ?? times(0.5, frontWidth);
  const pocketDrop: Measure = params.pocketDrop ?? times(0.25, panel);
  const pocketDepth: Measure = params.pocketDepth ?? times(0.25, panel);

  const track: Measure = plus(zipTravel, times(2, zipStop));
  const frontZ: Measure = plus(times(0.5, depth), wall);
  const sideDepth: Measure = plus(times(2, frontZ), backRoom);
  const backZ: Measure = less(plus(frontZ, times(0.5, wall)), plus(sideDepth, times(-0.5, wall)));
  const shoulderY: Measure = times(-1, sleeveLength);
  const panelMidY: Measure = less(shoulderY, times(0.5, panel));
  const opening: Measure = less(width, times(2, frontWidth));
  const sleeveDepth: Measure = plus(sleeveWidth, times(2, wall));
  const collarR: Measure = times(0.5, collarDiameter);
  const collarOut: Measure = plus(times(0.5, wall), collarR);
  const collarZ: Measure = plus(frontZ, collarOut);
  const sleeveX: Measure = plus(times(0.5, plus(width, sleeveWidth)), wall);
  const halfFrontW: Measure = times(0.5, frontWidth);
  const frontCenterX: Measure = less(times(0.5, width), halfFrontW);
  const halfSleeveW: Measure = times(0.5, sleeveWidth);
  const sleeveMidY: Measure = times(-0.5, sleeveLength);
  const bagTopLocal: Measure = less(times(0.5, pocketMouth), pocketDrop);
  const sheetOpt =
    params.sheet !== undefined
      ? { yields: { type: "sheet" as const, along: "y" as const, ...params.sheet } }
      : {};

  const rect = (x: Measure, y: Measure, w: Measure, h: Measure) => {
    const hw: Measure = times(0.5, w);
    const hh: Measure = times(0.5, h);
    return [
      { x: less(x, hw), y: less(y, hh) },
      { x: plus(x, hw), y: less(y, hh) },
      { x: plus(x, hw), y: plus(y, hh) },
      { x: less(x, hw), y: plus(y, hh) },
    ];
  };

  const trackBotY: Measure = less(shoulderY, plus(collarHeight, track));
  const zipPullY: Measure = plus(trackBotY, zipStop);
  const zipPullZ: Measure = plus(frontZ, wall);

  const pieces: Record<string, IObjectPart.IPiece> = {
    back: boxPiece([width, panel, wall], {
      matter: "fabric",
      color: colors.cloth,
      at: [0, panelMidY, backZ],
    }),
    "collar-band": boxPiece([opening, collarHeight, wall], {
      matter: "fabric",
      color: colors.seam,
      at: [0, less(shoulderY, times(0.5, collarHeight)), frontZ],
    }),
    closurePath: boxPiece([opening, track, wall], {
      matter: "plastic",
      color: colors.zipper,
      at: [0, plus(trackBotY, times(0.5, track)), frontZ],
    }),
    zipPull: boxPiece([pullWidth, pullHeight, wall], {
      matter: "steel",
      color: colors.pull,
      at: [0, zipPullY, zipPullZ],
      on: "zip",
    }),
    "hold-stripe": rodPiece(collarR, collarLength, {
      matter: "fabric",
      color: colors.collar,
      at: [0, shoulderY, collarZ],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
    "back-collar-stripe": rodPiece(collarR, collarLength, {
      matter: "fabric",
      color: colors.collar,
      at: [0, shoulderY, less(backZ, collarOut)],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
  };

  const sites: Record<string, IObjectPart.ISite> = {
    wear: { at: [0, 0, 0], surface: { type: "point" }, matter: "fabric" },
    grip: {
      at: [0, shoulderY, collarZ],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "span", length: collarLength, radius: collarR },
      matter: "fabric",
    },
    backCollar: {
      at: [0, shoulderY, less(backZ, collarOut)],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      surface: { type: "span", length: collarLength, radius: collarR },
      matter: "fabric",
    },
  };

  for (const { side, sign, suffix } of [
    { side: "left", sign: 1 as const, suffix: "Left" },
    { side: "right", sign: -1 as const, suffix: "Right" },
  ]) {
    const fcX: Measure = times(sign, frontCenterX);
    const sideX: Measure = times(sign, plus(times(0.5, width), times(0.5, wall)));
    const sideZ: Measure = less(plus(frontZ, times(0.5, wall)), times(0.5, sideDepth));
    const slCenterX: Measure = times(sign, sleeveX);
    const frontInnerZ: Measure = less(frontZ, times(0.5, wall));
    const pocketX: Measure = plus(fcX, times(sign, pocketAcross));
    const bagTopY: Measure = plus(panelMidY, bagTopLocal);
    const edgeW: Measure = plus(pocketWidth, lining);

    pieces[`${side}-front`] = {
      shape: {
        type: "extrusion",
        depth: wall,
        outer: rect(0, 0, frontWidth, panel),
        holes: [rect(times(sign, pocketAcross), times(-1, pocketDrop), pocketWidth, pocketMouth)],
      },
      matter: "fabric",
      volume: product<string>(frontWidth, panel, wall, 0.9),
      color: colors.cloth,
      at: [fcX, panelMidY, frontZ],
      ...sheetOpt,
    };
    pieces[`${side}-side`] = boxPiece([wall, panel, sideDepth], {
      matter: "fabric",
      color: colors.seam,
      at: [sideX, panelMidY, sideZ],
    });
    pieces[`${side}-sleeve-front`] = boxPiece([sleeveWidth, sleeveLength, wall], {
      matter: "fabric",
      color: colors.cloth,
      at: [slCenterX, sleeveMidY, plus(halfSleeveW, times(0.5, wall))],
      ...sheetOpt,
    });
    pieces[`${side}-sleeve-back`] = boxPiece([sleeveWidth, sleeveLength, wall], {
      matter: "fabric",
      color: colors.cloth,
      at: [slCenterX, sleeveMidY, times(-1, plus(halfSleeveW, times(0.5, wall)))],
      ...sheetOpt,
    });
    pieces[`${side}-sleeve-inner`] = boxPiece([wall, sleeveLength, sleeveDepth], {
      matter: "fabric",
      color: colors.seam,
      at: [less(slCenterX, times(sign, plus(halfSleeveW, times(0.5, wall)))), sleeveMidY, 0],
      ...sheetOpt,
    });
    pieces[`${side}-sleeve-outer`] = boxPiece([wall, sleeveLength, sleeveDepth], {
      matter: "fabric",
      color: colors.seam,
      at: [plus(slCenterX, times(sign, plus(halfSleeveW, times(0.5, wall)))), sleeveMidY, 0],
      ...sheetOpt,
    });
    pieces[`${side}-pocket-back`] = boxPiece([plus(edgeW, lining), pocketDepth, lining], {
      matter: "fabric",
      color: colors.seam,
      at: [pocketX, less(bagTopY, times(0.5, pocketDepth)), less(frontInnerZ, plus(pocketRoom, times(0.5, lining)))],
    });
    pieces[`${side}-pocket-top`] = boxPiece([pocketWidth, lining, pocketRoom], {
      matter: "fabric",
      color: colors.seam,
      at: [pocketX, less(bagTopY, times(0.5, lining)), less(frontInnerZ, times(0.5, pocketRoom))],
    });
    pieces[`${side}-pocket-bottom`] = boxPiece([pocketWidth, lining, pocketRoom], {
      matter: "fabric",
      color: colors.seam,
      at: [pocketX, plus(less(bagTopY, pocketDepth), times(0.5, lining)), less(frontInnerZ, times(0.5, pocketRoom))],
    });
    pieces[`${side}-pocket-left`] = boxPiece([lining, pocketDepth, pocketRoom], {
      matter: "fabric",
      color: colors.seam,
      at: [plus(pocketX, times(0.5, edgeW)), less(bagTopY, times(0.5, pocketDepth)), less(frontInnerZ, times(0.5, pocketRoom))],
    });
    pieces[`${side}-pocket-right`] = boxPiece([lining, pocketDepth, pocketRoom], {
      matter: "fabric",
      color: colors.seam,
      at: [less(pocketX, times(0.5, edgeW)), less(bagTopY, times(0.5, pocketDepth)), less(frontInnerZ, times(0.5, pocketRoom))],
    });

    const innerEdgeX: Measure = times(sign, times(0.5, opening));
    const frontOuterZ: Measure = plus(frontZ, times(0.5, wall));
    sites[`${side}SleeveMouth`] = {
      at: [slCenterX, 0, halfSleeveW],
      turn: OBJECT_TURNS.NEG_X_FACING_NEG_Z,
      surface: { type: "rectangle", width: sleeveWidth, depth: sleeveWidth },
      matter: "fabric",
    };
    sites[`${side}SleeveExit`] = {
      at: [slCenterX, shoulderY, 0],
      surface: { type: "point" },
      matter: "fabric",
    };
    sites[`${side}Lapel`] = {
      at: [innerEdgeX, less(shoulderY, times(0.25, panel)), frontOuterZ],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "span", length: wall, radius: times(0.5, wall) },
      matter: "fabric",
    };
    sites[`front${suffix}Edge`] = {
      at: [innerEdgeX, less(panelMidY, times(0.25, panel)), frontOuterZ],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "span", length: wall, radius: times(0.5, wall) },
      matter: "fabric",
    };
    sites[`${side}Pocket`] = {
      at: [pocketX, less(panelMidY, pocketDrop), frontOuterZ],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "rectangle", width: pocketWidth, depth: pocketMouth },
      matter: "fabric",
    };
    sites[`${side}ShoulderSeam`] = {
      at: [times(sign, shoulderSeam), shoulderY, less(backZ, times(0.5, wall))],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      surface: { type: "span", length: wall, radius: times(0.5, wall) },
      matter: "fabric",
    };
    sites[`front${suffix}Seam`] = {
      at: [fcX, shoulderY, frontZ],
      surface: { type: "rectangle", width: frontWidth, depth: wall },
      matter: "fabric",
    };
  }

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, FITTING_DETAILS.stageJacket),
    moves: {
      zip: {
        type: "slide",
        at: [0, zipPullY, zipPullZ],
        range: [0, zipTravel],
      },
    },
    sites,
  });
}
