import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePen } from "../../models/props/equipment/AutoMovieArchetypePen";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { PEN_COLORS } from "../handheld-accessories/PEN_COLORS";
import { PEN_DRESS } from "../handheld-accessories/PEN_DRESS";
import { penNoseForm } from "../handheld-accessories/penNoseForm";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** An estimated ballpoint's point and the hold behind its tip, metres. */
const POINT = { pointLength: 0.012, tipDiameter: 0.001, pinch: 0.03 } as const;

/**
 * Density of a barrel with its refill and the air in it, kg/m³. With it the reference pen has
 * its mass.
 */
const FILLED: number = 789;

/**
 * A round pen lying on the ground along `+Z`, its writing tip at the far end. A click button
 * stands out of its base toward `-Z` and sinks into the barrel.
 */
export function declarePenPart(
  params: AutoMovieArchetypePen.IPartParams,
  reference: Readonly<Record<AutoMovieArchetypePen.Dimension, number>>,
): IAutoMoviePartAssembly {
  const { clickButton } = params;
  const { size, kg } = ownSizes(reference, params, [
    clickButton,
    params.pointLength,
    params.tipDiameter,
  ]);
  const { length } = size;
  const radius: Measure = times(0.5, size.thickness);
  const pointLength: Measure = params.pointLength ?? POINT.pointLength;
  const ball: Measure = times(0.5, params.tipDiameter ?? POINT.tipDiameter);
  const pinch: Measure = params.pinch ?? POINT.pinch;
  const barrel: Measure = less(length, pointLength);
  const colors = { ...PEN_COLORS, ...params.colors };
  const along = { turn: OBJECT_TURNS.Y_TO_POS_Z, kgPerM3: FILLED } as const;

  // Clock the clip diagonally so the pen rests on its barrel. The refill and barrel
  // density already includes the clip's mass.
  const clip = (offset: number, station: number) => {
    return {
      matter: "plastic",
      color: colors.barrel,
      drawn: true,
      turn: tilted("z", 45),
      at: [0, radius, times(station, barrel)],
      mount: [times(scaled<never>(-1, offset), size.thickness), 0, 0],
    } as const;
  };
  const pieces: Record<string, IObjectPart.IPiece> = {
    bridge: boxPiece(
      [times(0.12, size.thickness), times(0.2, size.thickness), times(0.025, barrel)],
      clip(0.54, 0.045),
    ),
    clip: boxPiece(
      [times(0.05, size.thickness), times(0.2, size.thickness), times(0.3, barrel)],
      clip(0.575, 0.1825),
    ),
    barrel: rodPiece(radius, barrel, {
      ...along,
      matter: "plastic",
      color: colors.barrel,
      at: [0, radius, times(0.5, barrel)],
    }),
    point: {
      ...turnedPiece(
        [
          { y: 0, radius },
          { y: pointLength, radius: ball },
        ],
        { ...along, matter: "steel", color: colors.point, at: [0, radius, barrel] },
      ),
      drawing: penNoseForm<string>(radius, ball, pointLength),
    },
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {
    // From the point to as far behind the fingers.
    grip: bodyGrip(
      [0, radius, less(length, pinch)],
      "z+y",
      times(2, less(pinch, pointLength)),
      radius,
      { matter: "plastic" },
    ),
    face: {
      at: [0, radius, length],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "round", radius: ball },
      matter: "steel",
    },
  };
  if (clickButton !== undefined) {
    const sunk: Measure = times(0.5, clickButton.diameter);
    const out: Measure = times(-1, clickButton.length);
    pieces["clickButton"] = {
      ...rodPiece(sunk, clickButton.length, {
        matter: "steel",
        color: colors.button,
        roughness: 0.2,
        at: [0, radius, times(0.5, out)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        on: "clickButton",
      }),
      drawing: PROP_DRESSES.button,
    };
    moves["clickButton"] = {
      type: "slide",
      range: [0, clickButton.travel],
      at: [0, radius, out],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    };
    sites["clickButtonPad"] = {
      at: [0, radius, out],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      surface: { type: "round", radius: sunk },
      matter: "steel",
      on: "clickButton",
    };
  }
  return declareObjectPart({ kg, pieces: dressPieces(pieces, PEN_DRESS), moves, sites });
}
