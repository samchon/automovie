import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { RITUAL_PROPS_UNITS } from "./RITUAL_PROPS_UNITS";

/**
 * The limits of each prop's measurements. A prop reports a measurement that
 * only another prop has.
 */
export const RITUAL_PROPS_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeRitualProps.Kind,
    IAutoMovieModelOption<AutoMovieArchetypeRitualProps.Dimension>
  >
> = {
  meditationCushion: {
    limits: authoredLimits(RITUAL_PROPS_UNITS, {
      diameter: "The cushion is round.",
      height: "The cushion lifts the sitter's hips.",
      mass: "The filling weighs something.",
    }),
  },
  prayerMat: {
    limits: authoredLimits(RITUAL_PROPS_UNITS, {
      width: "The mat holds both knees side by side.",
      length: "The mat reaches from the feet past the forehead.",
      thickness: "The mat is a woven sheet.",
      kneeDistance: "The knees rest ahead of the near end.",
      palmDistance: "The palms rest ahead of the near end.",
      foreheadDistance: "The forehead rests ahead of the near end.",
      zoneWidth: "Each zone holds a contact across the mat.",
      zoneDepth: "Each zone holds a contact along the mat.",
      mass: "The mat weighs something.",
    }),
  },
  incenseStick: {
    limits: authoredLimits(RITUAL_PROPS_UNITS, {
      length: "The stick runs from its bare end to its ember.",
      coreDiameter: "The core is a bamboo splint.",
      coatedDiameter: "The scented paste coats the core.",
      bareLength: "The fingers hold the uncoated end.",
      mass: "The stick weighs something.",
    }),
  },
  incenseBurner: {
    limits: authoredLimits(RITUAL_PROPS_UNITS, {
      diameter: "The bowl is round.",
      height: "The bowl rises above its feet.",
      wallThickness: "The bowl is cast with a wall.",
      floorThickness: "The bowl has a floor.",
      ashDepth: "The ash holds a stick upright.",
      footHeight: "The feet lift the hot bowl off the table.",
      footDiameter: "The feet are round.",
      mass: "The bowl weighs something.",
    }),
  },
};
