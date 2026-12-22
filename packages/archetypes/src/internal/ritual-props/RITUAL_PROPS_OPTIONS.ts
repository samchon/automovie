import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { authoredLimit } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeRitualProps.Dimension;

const LENGTH = authoredLimit<Dimension>("m");
const MASS = authoredLimit<Dimension>("kg");

/**
 * The limits of each prop's measurements. A prop refuses a measurement that
 * only another prop has.
 */
export const RITUAL_PROPS_OPTIONS: Readonly<
  Record<AutoMovieArchetypeRitualProps.Kind, IAutoMovieModelOption<Dimension>>
> = {
  meditationCushion: {
    limits: { diameter: LENGTH, height: LENGTH, mass: MASS },
  },
  prayerMat: {
    limits: {
      width: LENGTH,
      length: LENGTH,
      thickness: LENGTH,
      kneeDistance: LENGTH,
      palmDistance: LENGTH,
      foreheadDistance: LENGTH,
      zoneWidth: LENGTH,
      zoneDepth: LENGTH,
      mass: MASS,
    },
  },
  incenseStick: {
    limits: {
      length: LENGTH,
      coreDiameter: LENGTH,
      coatedDiameter: LENGTH,
      bareLength: LENGTH,
      mass: MASS,
    },
  },
  incenseBurner: {
    limits: {
      diameter: LENGTH,
      height: LENGTH,
      bore: LENGTH,
      floorThickness: LENGTH,
      ashDepth: LENGTH,
      footHeight: LENGTH,
      footDiameter: LENGTH,
      mass: MASS,
    },
  },
};
