import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { WOODWORKING_TOOLS_UNITS } from "./WOODWORKING_TOOLS_UNITS";

/**
 * The limits of each kind's measurements. A kind refuses a measurement that
 * only another kind has.
 */
export const WOODWORKING_TOOLS_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeWoodworkingTool.Kind,
    IAutoMovieModelOption<AutoMovieArchetypeWoodworkingTool.Dimension>
  >
> = {
  sandingBlock: {
    limits: authoredLimits(WOODWORKING_TOOLS_UNITS, {
      blockLength: "The block runs along the sanding stroke.",
      blockWidth: "The hand closes across the block.",
      blockHeight: "The block lifts the hand off the work.",
      sheetThickness: "The abrasive sheet covers the block's bottom.",
      mass: "The block weighs something.",
    }),
  },
  measuringTape: {
    limits: authoredLimits(WOODWORKING_TOOLS_UNITS, {
      caseLength: "The case runs from its back to its mouth.",
      caseWidth: "The hand closes across the case.",
      caseHeight: "The case holds the wound blade.",
      caseWall: "The case is a shell.",
      travel: "The blade draws out of the mouth.",
      bladeWidth: "The blade has two edges.",
      bladeThickness: "The blade is a steel strip.",
      bladeCurve: "The blade's edges rise, which keeps it straight.",
      hookDrop: "The hook hangs below the blade to catch an edge.",
      lockLength: "The thumb lies along the lock button.",
      buttonRise: "The lock button stands above the case.",
      lockTravel: "The thumb presses the lock button in.",
      mass: "The tape weighs something.",
    }),
  },
  chisel: {
    limits: authoredLimits(WOODWORKING_TOOLS_UNITS, {
      handleLength: "The hand closes along the handle.",
      handleDiameter: "The hand closes round the handle.",
      ferruleLength: "The ferrule covers the handle's front end.",
      ferruleDiameter: "The ferrule goes round the handle.",
      neckLength: "The neck joins the handle to the blade.",
      bladeLength: "The blade runs from its shoulder to its edge.",
      bevelLength: "The bevel is ground back from the edge.",
      bladeWidth: "The edge cuts a width.",
      bladeThickness: "The blade is a steel bar.",
      mass: "The chisel weighs something.",
    }),
  },
};
