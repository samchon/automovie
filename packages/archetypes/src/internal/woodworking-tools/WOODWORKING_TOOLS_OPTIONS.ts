import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { authoredLimit } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeWoodworkingTool.Dimension;

const LENGTH = authoredLimit<Dimension>("m");
const MASS = authoredLimit<Dimension>("kg");

/**
 * The limits of each kind's measurements. A kind refuses a measurement that
 * only another kind has.
 */
export const WOODWORKING_TOOLS_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeWoodworkingTool.Kind,
    IAutoMovieModelOption<Dimension>
  >
> = {
  sandingBlock: {
    limits: {
      blockLength: LENGTH,
      blockWidth: LENGTH,
      blockHeight: LENGTH,
      sheetThickness: LENGTH,
      mass: MASS,
    },
  },
  measuringTape: {
    limits: {
      caseLength: LENGTH,
      caseWidth: LENGTH,
      caseHeight: LENGTH,
      extension: LENGTH,
      travel: LENGTH,
      bladeWidth: LENGTH,
      bladeThickness: LENGTH,
      bladeCurve: LENGTH,
      hookDrop: LENGTH,
      lockWidth: LENGTH,
      lockLength: LENGTH,
      buttonRise: LENGTH,
      lockTravel: LENGTH,
      mass: MASS,
    },
  },
  chisel: {
    limits: {
      handleLength: LENGTH,
      handleDiameter: LENGTH,
      ferruleLength: LENGTH,
      ferruleDiameter: LENGTH,
      neckLength: LENGTH,
      bladeLength: LENGTH,
      bevelLength: LENGTH,
      bladeWidth: LENGTH,
      bladeThickness: LENGTH,
      mass: MASS,
    },
  },
};
