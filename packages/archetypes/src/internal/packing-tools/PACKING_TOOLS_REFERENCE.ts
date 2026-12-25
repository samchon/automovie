import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";

/** One layout of each packing tool. The sizes are estimates that an author can state over. */
export const PACKING_TOOLS_REFERENCE: Readonly<{
  boxCutter: Readonly<
    Record<AutoMovieArchetypePackingTools.BoxCutterDimension, number>
  >;
  packingTapeDispenser: Readonly<
    Record<AutoMovieArchetypePackingTools.PackingTapeDispenserDimension, number>
  >;
}> = {
  boxCutter: {
    bodyLength: 0.16,
    bodyWidth: 0.036,
    bodyThickness: 0.018,
    bladeLength: 0.1,
    bladeWidth: 0.018,
    bladeThickness: 0.0005,
    sliderTravel: 0.045,
    sliderLength: 0.026,
    sliderWidth: 0.014,
    sliderRise: 0.006,
    mass: 0.09,
  },
  packingTapeDispenser: {
    handleLength: 0.11,
    handleWidth: 0.03,
    handleDepth: 0.036,
    frameThickness: 0.004,
    rollDiameter: 0.11,
    rollWidth: 0.048,
    coreDiameter: 0.076,
    rollerDiameter: 0.02,
    rollerDrop: 0.035,
    leadLength: 0.022,
    tapeThickness: 0.0002,
    cutterDepth: 0.012,
    cutterThickness: 0.0008,
    mass: 0.55,
  },
};
