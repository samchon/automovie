import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { PACKING_TOOLS_UNITS } from "./PACKING_TOOLS_UNITS";

/**
 * The limits of each kind's measurements. A kind reports a measurement that
 * only the other kind has. Each builder adds the laws of its own open sizes.
 */
export const PACKING_TOOLS_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypePackingTools.Kind,
    IAutoMovieModelOption<AutoMovieArchetypePackingTools.Dimension>
  >
> = {
  boxCutter: {
    limits: authoredLimits(PACKING_TOOLS_UNITS, {
      bodyLength: "The body reaches from its tail to its nose.",
      bodyWidth: "The body is as wide as its broad face.",
      bodyThickness: "The body holds the blade between two faces.",
      bladeLength: "The blade runs back from its tip.",
      bladeWidth: "The blade has an edge and a back.",
      bladeThickness: "The blade is a steel strip.",
      sliderTravel: "The slider pushes the blade out of the nose.",
      sliderLength: "The thumb lies along the slider.",
      sliderWidth: "The thumb lies across the slider.",
      sliderRise: "The slider stands above the body for the thumb.",
      mass: "The cutter weighs something.",
    }),
  },
  packingTapeDispenser: {
    limits: authoredLimits(PACKING_TOOLS_UNITS, {
      handleLength: "The hand closes along the handle.",
      handleWidth: "The handle has two sides.",
      handleDepth: "The handle lies between the palm and the fingers.",
      frameThickness: "The frame is cut from a plate.",
      rollDiameter: "The tape is wound to a roll.",
      rollWidth: "The tape has two edges.",
      coreDiameter: "The tape is wound on a core.",
      rollerDiameter: "The roller turns on the tape.",
      rollerDrop: "The tape runs down from the roll to the roller.",
      leadLength: "The tape's free end rises from the roller to the cutter.",
      tapeThickness: "The tape is a film.",
      cutterDepth: "The cutter's teeth reach forward over the roller.",
      cutterThickness: "The cutter is a steel strip.",
      mass: "The dispenser weighs something.",
    }),
  },
};
