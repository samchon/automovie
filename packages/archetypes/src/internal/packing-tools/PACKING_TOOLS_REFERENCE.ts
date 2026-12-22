import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";

/** Authored layouts for each packing tool; no product was measured. */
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
    bladeLength: 0.095,
    bladeWidth: 0.018,
    bladeThickness: 0.0006,
    sliderTravel: 0.045,
    sliderLength: 0.026,
    sliderWidth: 0.014,
    sliderRise: 0.006,
    mass: 0.09,
  },
  packingTapeDispenser: {
    length: 0.22,
    width: 0.07,
    height: 0.18,
    baseThickness: 0.018,
    baseGap: 0.006,
    rollDiameter: 0.1,
    rollWidth: 0.048,
    coreDiameter: 0.076,
    handleDiameter: 0.014,
    handClearance: 0.035,
    tapeThickness: 0.0005,
    cutterWidth: 0.048,
    cutterDepth: 0.014,
    cutterThickness: 0.0006,
    mass: 0.45,
  },
};
