import { PEN_REFERENCE } from "./PEN_REFERENCE";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypePen } from "../../../../templates/props/AutoMovieArchetypePen";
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
import { forwarded } from "../part-templates/mechanism/forwarded";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;
type PenDim = "length" | "thickness" | "pointLength" | "tipDiameter" | "pinch" | "clickLength" | "clickDiameter" | "clickTravel";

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
  params: AutoMovieArchetypePen.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<AutoMovieArchetypePen.Dimension, number>> = PEN_REFERENCE;
  const { clickButton } = params;
  const { size, kg } = ownSizes(reference, params, [
    clickButton,
    params.pointLength,
    params.tipDiameter,
  ]);
  const { length } = size;
  const radius: Measure = times(0.5, size.thickness);
  const pointLength: Measure = params.pointLength ?? POINT.pointLength;
  const tipDiameter: Measure = params.tipDiameter ?? POINT.tipDiameter;
  const ball: Measure = times(0.5, tipDiameter);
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
    sites["clickButton"] = {
      at: [0, radius, out],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      surface: { type: "round", radius: sunk },
      matter: "steel",
    };
    sites["clickButtonPad"] = {
      at: [0, radius, out],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      surface: { type: "round", radius: sunk },
      matter: "steel",
      on: "clickButton",
    };
  }
  const pen = declareObjectPart({ kg, pieces: dressPieces(pieces, PEN_DRESS), moves, sites });
  const units: Partial<Record<PenDim, AutoMovieModelUnit>> = {
    length: "m",
    thickness: "m",
    pointLength: "m",
    tipDiameter: "m",
    pinch: "m",
    ...(clickButton !== undefined
      ? { clickLength: "m" as const, clickDiameter: "m" as const, clickTravel: "m" as const }
      : {}),
  };
  const limits: Partial<Record<PenDim, IAutoMovieModelLimit<PenDim>>> = {
    pinch: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "The point ends before the grip." },
    pointLength: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "The point ends before the grip." },
    tipDiameter: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "The point narrows from the barrel." },
  };
  const constraints: IAutoMovieModelConstraint<PenDim>[] = [
    {
      terms: { pinch: 1, pointLength: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The point ends before the grip.",
    },
    {
      terms: { length: 1, pinch: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The grip sits on the barrel behind the tip.",
    },
    {
      terms: { thickness: 1, tipDiameter: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The point narrows from the barrel.",
    },
    ...(clickButton !== undefined
      ? [
          {
            terms: { thickness: 1, clickDiameter: -1 },
            minimum: 0,
            open: "minimum" as const,
            reason: "The click button fits in the barrel.",
          },
          {
            terms: { clickLength: 1, clickTravel: -1 },
            minimum: 0,
            reason: "The click button travels within its length.",
          },
        ]
      : []),
  ];
  const bindings: Partial<Record<PenDim, Measure>> = {
    length,
    thickness: size.thickness,
    pointLength,
    tipDiameter,
    pinch,
    ...(clickButton !== undefined
      ? {
          clickLength: clickButton.length,
          clickDiameter: clickButton.diameter,
          clickTravel: clickButton.travel,
        }
      : {}),
  };
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(pen, {
        draw: {
          family: "pen",
          units,
          limits,
          constraints,
          unseeded: "midpoint",
        },
        bindings,
      }),
    },
    joins: {},
    ...forwarded("drawn", pen),
  });
}
