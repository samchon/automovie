import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { ruleLimit } from "../authored-measures/ruleLimit";

type Dimension = AutoMovieArchetypeStick.Dimension;

const WEIGHT = authoredLimit<Dimension>("kg", "Weighed stick");

/** From flat to any depth. */
const fromFlat = (source: string): IAutoMovieModelLimit<Dimension> =>
  ruleLimit<Dimension>("m", 0, null, source);

/**
 * What a stick's own form asks of a size, by stick. A sport's rule bounds no size
 * its author states; it only gives the size where the author states none.
 */
export const STICK_LIMITS: Readonly<
  Record<
    AutoMovieArchetypeStick.Kind,
    Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>
  >
> = {
  iceHockey: {
    mass: WEIGHT,
    bladeThickness: authoredLimit("m", "Measured blade thickness"),
    curve: fromFlat("A blade is straight or curved toward its face."),
    lie: {
      required: true,
      minimum: 90,
      maximum: 180,
      open: "maximum",
      unit: "degrees",
      source: "A shaft stands on the blade's heel or leans away from the toe.",
    },
  },
  fieldHockey: {
    mass: WEIGHT,
    toeLength: authoredLimit("m", "Measured head from heel to toe"),
  },
  lacrosse: {
    mass: WEIGHT,
    depth: authoredLimit("m", "Measured crosse shaft diameter"),
  },
  cricketBat: {
    mass: WEIGHT,
    handleDiameter: authoredLimit("m", "Measured handle diameter"),
    camber: fromFlat("A face is flat or rounded."),
    bow: fromFlat("A blade is straight or bowed forward at its ends."),
  },
};
