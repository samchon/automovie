import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { WOODWORKING_TOOLS_UNITS } from "./WOODWORKING_TOOLS_UNITS";

/**
 * The limits of each kind's measurements. A kind reports a measurement that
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
      topInset: "The block narrows to its top on every side.",
      cornerCut: "The block's upright corners are cut.",
      sheetThickness: "The abrasive sheet covers the block's bottom.",
      sheetRise: "The abrasive sheet turns up at the block's ends.",
      mass: "The block weighs something.",
    }),
  },
  measuringTape: {
    limits: authoredLimits(WOODWORKING_TOOLS_UNITS, {
      caseLength: "The case runs from its back to its mouth.",
      caseWidth: "The hand closes across the case.",
      caseHeight: "The case holds the wound blade.",
      caseWall: "The case is a shell.",
      cornerLength: "The case's front corners are cut along its length.",
      cornerHeight: "The case's front corners are cut along its height.",
      leafLength: "Each drawn leaf is a length of blade.",
      travel: "The blade draws out of the mouth.",
      bladeWidth: "The blade has two edges.",
      bladeThickness: "The blade is a steel strip.",
      bladeCurve: "The blade's edges rise, which keeps it straight.",
      hookDrop: "The hook hangs below the blade to catch an edge.",
      hookThickness: "The hook is a plate.",
      lockPlace: "The lock button's middle stands ahead of the case's back.",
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
      buttDiameter: "The palm or a mallet strikes the handle's butt.",
      waistDiameter: "The handle narrows between its ends.",
      ferruleLength: "The ferrule covers the handle's front end.",
      ferruleDiameter: "The ferrule goes round the handle.",
      neckDiameter: "The neck is round where it leaves the handle.",
      neckLength: "The neck joins the handle to the blade.",
      shoulderLength: "The neck's last part widens to the blade.",
      bladeLength: "The blade runs from its shoulder to its edge.",
      bevelLength: "The bevel is ground back from the edge.",
      bladeWidth: "The edge cuts a width.",
      bladeThickness: "The blade is a steel bar.",
      mass: "The chisel weighs something.",
    }),
  },
};
