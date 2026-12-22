import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";

/** Authored layouts for each garden tool; no product was measured. */
export const GARDEN_TOOLS_REFERENCE: Readonly<{
  handTrowel: Readonly<
    Record<AutoMovieArchetypeGardenTool.HandTrowelDimension, number>
  >;
  pruningShears: Readonly<
    Record<AutoMovieArchetypeGardenTool.PruningShearsDimension, number>
  >;
  seedling: Readonly<
    Record<AutoMovieArchetypeGardenTool.SeedlingDimension, number>
  >;
}> = {
  handTrowel: {
    handleLength: 0.115,
    handleDiameter: 0.032,
    neckLength: 0.03,
    neckDiameter: 0.01,
    bladeLength: 0.16,
    bladeWidth: 0.075,
    bladeDepth: 0.025,
    bladeThickness: 0.0015,
    mass: 0.18,
  },
  pruningShears: {
    handleLength: 0.17,
    gripLength: 0.1,
    handleWidth: 0.018,
    handleThickness: 0.014,
    handleSpread: 0.025,
    bladeLength: 0.06,
    bladeWidth: 0.02,
    bladeThickness: 0.003,
    opening: 35,
    mass: 0.25,
  },
  seedling: {
    potTopDiameter: 0.09,
    potBottomDiameter: 0.065,
    potHeight: 0.11,
    potWall: 0.003,
    stemHeight: 0.07,
    stemDiameter: 0.004,
    leafLength: 0.035,
    leafWidth: 0.018,
    mass: 0.35,
  },
};
