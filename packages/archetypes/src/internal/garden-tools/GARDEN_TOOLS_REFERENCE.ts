import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";

/** One garden tool of each kind. The sizes are estimates that an author can state over. */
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
  seedlingPlug: Readonly<
    Record<AutoMovieArchetypeGardenTool.SeedlingPlugDimension, number>
  >;
  nurseryPot: Readonly<
    Record<AutoMovieArchetypeGardenTool.NurseryPotDimension, number>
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
    handleLength: 0.14,
    gripLength: 0.1,
    handleWidth: 0.018,
    handleThickness: 0.014,
    handleSpread: 0.018,
    bladeLength: 0.06,
    bladeWidth: 0.024,
    bladeThickness: 0.003,
    opening: 25,
    mass: 0.25,
  },
  seedling: {
    potTopDiameter: 0.09,
    potBottomDiameter: 0.065,
    potHeight: 0.085,
    potWall: 0.0015,
    stemHeight: 0.09,
    stemDiameter: 0.004,
    leafLength: 0.045,
    leafWidth: 0.02,
    mass: 0.3,
  },
  seedlingPlug: {
    rootTopDiameter: 0.08,
    rootBottomDiameter: 0.06,
    rootHeight: 0.07,
    stemHeight: 0.09,
    stemDiameter: 0.004,
    leafLength: 0.045,
    leafWidth: 0.02,
    mass: 0.28,
  },
  nurseryPot: {
    potTopDiameter: 0.09,
    potBottomDiameter: 0.065,
    potHeight: 0.085,
    potWall: 0.0015,
    mass: 0.02,
  },
};
