import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";

/**
 * The limits of each kind's measurements. A kind reports a measurement that
 * only another kind has.
 */
export const GARDEN_TOOLS_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeGardenTool.Kind,
    IAutoMovieModelOption<AutoMovieArchetypeGardenTool.Dimension>
  >
> = {
  handTrowel: {
    limits: authoredLimits(GARDEN_TOOLS_UNITS, {
      handleLength: "The hand closes along the handle.",
      handleDiameter: "The hand closes round the handle.",
      neckLength: "The neck joins the handle to the scoop.",
      neckDiameter: "The neck is a steel rod.",
      bladeLength: "The scoop runs from the neck to its tip.",
      bladeWidth: "The scoop cuts a width of soil.",
      bladeDepth: "The scoop's sides rise and hold the soil.",
      bladeThickness: "The scoop is a steel sheet.",
      mass: "The trowel weighs something.",
    }),
  },
  pruningShears: {
    limits: authoredLimits(GARDEN_TOOLS_UNITS, {
      handleLength: "The handles reach back from the pivot.",
      gripLength: "The hand closes along the padded grips.",
      handleWidth: "Each grip has a width.",
      handleThickness: "Each grip is as thick as a finger can hold.",
      handleSpread: "The grips stand apart on both sides of the pivot.",
      bladeLength: "The blades reach forward from the pivot.",
      bladeWidth: "The blades are wide enough not to bend.",
      bladeThickness: "The blades are steel plates.",
      opening: "The blades part to take a stem.",
      mass: "The shears weigh something.",
    }),
  },
  seedling: {
    limits: authoredLimits(GARDEN_TOOLS_UNITS, {
      potTopDiameter: "The pot opens at its rim.",
      potBottomDiameter: "The pot stands on its floor.",
      potHeight: "The pot holds a depth of soil.",
      potWall: "The pot is a thin shell.",
      stemHeight: "The stem rises out of the soil.",
      stemDiameter: "The stem has a thickness.",
      leafLength: "The leaves reach out from the stem.",
      leafWidth: "The leaves have a width.",
      mass: "The potted seedling weighs something.",
    }),
  },
  seedlingPlug: {
    limits: authoredLimits(GARDEN_TOOLS_UNITS, {
      rootTopDiameter: "The root ball has a top.",
      rootBottomDiameter: "The root ball has a bottom.",
      rootHeight: "The root ball has a depth.",
      stemHeight: "The stem rises out of the soil.",
      stemDiameter: "The stem has a thickness.",
      leafLength: "The leaves reach out from the stem.",
      leafWidth: "The leaves have a width.",
      mass: "The lifted seedling weighs something.",
    }),
  },
  nurseryPot: {
    limits: authoredLimits(GARDEN_TOOLS_UNITS, {
      potTopDiameter: "The pot opens at its rim.",
      potBottomDiameter: "The pot stands on its floor.",
      potHeight: "The pot holds a depth of soil.",
      potWall: "The pot is a thin shell.",
      mass: "The pot weighs something.",
    }),
  },
};
