import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";

/** One layout of each woodworking tool. The sizes are estimates that an author can state over. */
export const WOODWORKING_TOOLS_REFERENCE: Readonly<{
  sandingBlock: Readonly<
    Record<AutoMovieArchetypeWoodworkingTool.SandingBlockDimension, number>
  >;
  measuringTape: Readonly<
    Record<AutoMovieArchetypeWoodworkingTool.MeasuringTapeDimension, number>
  > &
    Readonly<{ leaves: number }>;
  chisel: Readonly<
    Record<AutoMovieArchetypeWoodworkingTool.ChiselDimension, number>
  >;
}> = {
  sandingBlock: {
    blockLength: 0.14,
    blockWidth: 0.06,
    blockHeight: 0.035,
    topInset: 0.0054,
    cornerCut: 0.0084,
    sheetThickness: 0.001,
    sheetRise: 0.0158,
    mass: 0.16,
  },
  measuringTape: {
    leaves: 10,
    caseLength: 0.075,
    caseWidth: 0.036,
    caseHeight: 0.07,
    caseWall: 0.003,
    cornerLength: 0.0045,
    cornerHeight: 0.0084,
    leafLength: 0.06,
    travel: 0.5,
    bladeWidth: 0.025,
    bladeThickness: 0.0002,
    bladeCurve: 0.002,
    hookDrop: 0.012,
    hookThickness: 0.0008,
    lockPlace: 0.054,
    lockLength: 0.022,
    buttonRise: 0.006,
    lockTravel: 0.003,
    mass: 0.25,
  },
  chisel: {
    handleLength: 0.13,
    handleDiameter: 0.032,
    buttDiameter: 0.024,
    waistDiameter: 0.03,
    ferruleLength: 0.018,
    ferruleDiameter: 0.034,
    neckDiameter: 0.02,
    neckLength: 0.035,
    shoulderLength: 0.016,
    bladeLength: 0.1,
    bevelLength: 0.012,
    bladeWidth: 0.022,
    bladeThickness: 0.005,
    mass: 0.28,
  },
};
