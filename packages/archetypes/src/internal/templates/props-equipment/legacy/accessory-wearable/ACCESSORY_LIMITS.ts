import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../../../../templates/props/AutoMovieArchetypeAccessoryWearable";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { optionalLimit } from "../authored-measures/optionalLimit";
import { ACCESSORY_UNITS } from "./ACCESSORY_UNITS";

type Dimension = AutoMovieArchetypeAccessoryWearable.Dimension;

/** The authored limits of a belt. The room inside is that of a stated waist. */
export const ACCESSORY_LIMITS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>
> = {
  ...authoredLimits<Dimension>(ACCESSORY_UNITS, {
    length: "A belt states its length, or the waist that it goes round.",
    width: "A strap has a width.",
    buckleWidth: "A buckle spans the strap.",
    thickness: "A strap has a thickness.",
    mass: "A belt has a weight.",
  }),
  breadth: optionalLimit<Dimension>("m", "A closed belt leaves room from side to side."),
  depth: optionalLimit<Dimension>("m", "A closed belt leaves room from front to back."),
  pinTravel: {
    required: true,
    minimum: 0,
    maximum: 180,
    open: "minimum",
    unit: "degrees",
    source: "A pin turned half round lies on the strap behind it.",
  },
};
