import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { authoredLimit } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeClayWorkpiece.Dimension;

const LENGTH = authoredLimit<Dimension>("m");
const MASS = authoredLimit<Dimension>("kg");

/**
 * The limits of each form's measurements. A form refuses a measurement that
 * only the other form has.
 */
export const CLAY_WORKPIECE_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeClayWorkpiece.Kind,
    IAutoMovieModelOption<Dimension>
  >
> = {
  mound: {
    limits: {
      baseDiameter: LENGTH,
      shoulderDiameter: LENGTH,
      height: LENGTH,
      mass: MASS,
    },
  },
  vessel: {
    limits: {
      baseDiameter: LENGTH,
      rimDiameter: LENGTH,
      height: LENGTH,
      wallThickness: LENGTH,
      floorThickness: LENGTH,
      mass: MASS,
    },
  },
};
