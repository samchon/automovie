import type {
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { authoredLimit } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeGardenTool.Dimension;

const LENGTH = authoredLimit<Dimension>("m");
const MASS = authoredLimit<Dimension>("kg");
const OPENING: IAutoMovieModelLimit<Dimension> = {
  required: true,
  unit: "degrees",
  minimum: 0,
  maximum: 90,
  open: "minimum",
  source: "The authored opening angle of the shears, at most a right angle.",
};

/**
 * The limits of each kind's measurements. A kind refuses a measurement that
 * only another kind has.
 */
export const GARDEN_TOOLS_OPTIONS: Readonly<
  Record<AutoMovieArchetypeGardenTool.Kind, IAutoMovieModelOption<Dimension>>
> = {
  handTrowel: {
    limits: {
      handleLength: LENGTH,
      handleDiameter: LENGTH,
      neckLength: LENGTH,
      neckDiameter: LENGTH,
      bladeLength: LENGTH,
      bladeWidth: LENGTH,
      bladeDepth: LENGTH,
      bladeThickness: LENGTH,
      mass: MASS,
    },
  },
  pruningShears: {
    limits: {
      handleLength: LENGTH,
      gripLength: LENGTH,
      handleWidth: LENGTH,
      handleThickness: LENGTH,
      handleSpread: LENGTH,
      bladeLength: LENGTH,
      bladeWidth: LENGTH,
      bladeThickness: LENGTH,
      opening: OPENING,
      mass: MASS,
    },
  },
  seedling: {
    limits: {
      potTopDiameter: LENGTH,
      potBottomDiameter: LENGTH,
      potHeight: LENGTH,
      potWall: LENGTH,
      stemHeight: LENGTH,
      stemDiameter: LENGTH,
      leafLength: LENGTH,
      leafWidth: LENGTH,
      mass: MASS,
    },
  },
};
