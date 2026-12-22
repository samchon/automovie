import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";

/** Authored layouts for each woodworking tool; no product was measured. */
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
    sheetThickness: 0.001,
    mass: 0.16,
  },
  measuringTape: {
    leaves: 10,
    caseLength: 0.075,
    caseWidth: 0.036,
    caseHeight: 0.07,
    caseWall: 0.003,
    travel: 0.5,
    bladeWidth: 0.025,
    bladeThickness: 0.0002,
    bladeCurve: 0.002,
    hookDrop: 0.012,
    lockLength: 0.022,
    buttonRise: 0.006,
    lockTravel: 0.003,
    mass: 0.25,
  },
  chisel: {
    handleLength: 0.13,
    handleDiameter: 0.032,
    ferruleLength: 0.018,
    ferruleDiameter: 0.034,
    neckLength: 0.035,
    bladeLength: 0.1,
    bevelLength: 0.012,
    bladeWidth: 0.022,
    bladeThickness: 0.005,
    mass: 0.28,
  },
};
