import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeChopsticks } from "../../models/props/household/AutoMovieArchetypeChopsticks";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { CHOPSTICKS_COLORS } from "../handheld-accessories/CHOPSTICKS_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedFrame } from "../part-templates/turnedFrame";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** One stick along `+Z`, or two of which the upper one closes on the lower one's tip. */
export function declareChopsticksPart(
  params: AutoMovieArchetypeChopsticks.IPartParams,
  reference: Omit<AutoMovieArchetypeChopsticks.ISize, "hold">,
): IAutoMoviePartAssembly {
  const pair: boolean = params.kind !== "single";
  const { size, kg } = ownSizes(
    {
      length: reference.length,
      diameter: reference.diameter,
      gripLength: reference.gripLength,
      // The estimated mass is that of two sticks.
      mass: scaled<never>(pair ? 1 : 0.5, reference.mass),
    },
    params,
  );
  const { length, diameter, gripLength } = size;
  const { sticks: color } = { ...CHOPSTICKS_COLORS, ...params.colors };
  const radius: Measure = scaled<string>(0.5, diameter);
  const hold: Measure = params.hold ?? scaled<string>(quotient<never>(1, 3), length);
  const tip: Measure = difference<string>(length, radius);
  const lower: Pick<IObjectPart, "pieces"> & Required<Pick<IObjectPart, "sites">> = {
    pieces: {
      lower: rodPiece(radius, length, {
        matter: "wood",
        color,
        at: [0, radius, scaled<string>(0.5, length)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
    },
    sites: {
      grip: bodyGrip([0, radius, hold], "z-y", gripLength, radius, { matter: "wood" }),
      tips: {
        at: [pair ? radius : 0, radius, tip],
        surface: { type: "point" },
        matter: "wood",
      },
    },
  };
  if (!pair)
    return declareObjectPart({
      kg,
      ...lower,
      pieces: dressPieces(lower.pieces, FITTING_DETAILS.chopsticks),
    });

  // Closed, the upper stick leads from the hold down to the tips; at rest it leads up as far.
  const spread: Measure = params.spread ?? reference.spread;
  const lean: Measure = scaled<string>(0.5, spread);
  const back: Measure = difference<string>(tip, hold);
  const pivot: IObjectPart.Point = [0, 0, scaled<string>(-1, back)];
  return declareObjectPart({
    kg,
    fixed: {
      closed: { at: [diameter, radius, tip], ...turnedFrame("x", lean) },
      open: { on: "pinch", at: pivot, ...turnedFrame("x", scaled<string>(-1, spread)) },
    },
    pieces: dressPieces(
      {
        ...lower.pieces,
        upper: rodPiece(radius, length, {
          matter: "wood",
          color,
          on: "open",
          at: [0, 0, difference<string>(scaled<string>(0.5, length), hold)],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
      },
      FITTING_DETAILS.chopsticks,
    ),
    moves: {
      pinch: {
        type: "hinge",
        on: "closed",
        at: pivot,
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        range: [0, spread],
      },
    },
    sites: {
      ...lower.sites,
      // The index pad presses ahead of the thumb, on the side away from the lower stick.
      index: {
        on: "open",
        at: [radius, 0, scaled<string>(0.5, gripLength)],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: {
          type: "rectangle",
          width: scaled<string>(0.25, gripLength),
          depth: diameter,
        },
        matter: "wood",
      },
    },
  });
}
