import type { IAutoMovieModelValue } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { noted } from "../authored-measures/noted";
import { DOOR_ADA } from "./DOOR_ADA";

/**
 * The bands every door shares.
 */
export const DOOR_LEAF: Readonly<
  Partial<Record<AutoMovieArchetypeDoor.Dimension, IAutoMovieModelValue>>
> = {
  force: AutoMovieArchetypeBand.value(
    "N",
    22.2,
    noted(DOOR_ADA, "404.2.9, design the interior door at the 5 lbf (22.2 N) opening-force limit"),
  ),
  mass: AutoMovieArchetypeBand.value(
    "kg",
    74 * AutoMovieArchetypeUnits.POUND,
    {
      type: "web",
      title: "Masonite 36 by 80 inch six-panel solid-core prehung composite unit, specification weight 74 lb",
      address: "https://www.lowes.com/pd/Masonite-Traditional-Primed-6-Panel-Solid-Core-Molded-Composite-Pre-Hung-Door-Common-36-in-x-80-in-Actual-37-5-in-x-81-5-in/1000053923",
    },
  ),
};
