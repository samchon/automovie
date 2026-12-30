import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { countLimit } from "../authored-measures/countLimit";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SECTIONAL_DOOR_UNITS } from "./SECTIONAL_DOOR_UNITS";

type Dimension = AutoMovieArchetypeSectionalDoor.DrawDimension;

/** The handle must fit on one panel and stay below the lintel throughout the lift. */
export function sectionalDoorDraw(handle: AutoMovieArchetypeSectionalDoor.IBuild["handle"]) {
  const units = { ...SECTIONAL_DOOR_UNITS, panels: "" } as const;
  const handleTop = sum<never>(handle.above, scaled<never>(0.5, handle.height));
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "sectionalDoor",
    units,
    limits: {
      ...authoredLimits<Dimension>(units, {
        width: "The door closes an opening.",
        height: "The door closes an opening.",
        thickness: "A panel is solid.",
        mass: "Weigh the panels and their tracks.",
      }),
      panels: countLimit(1, "Panels close the opening.", MOST_COPIES),
    },
    // Test the full stack without dividing by a refused panel count.
    constraints: [{
      terms: { height: 1, panels: scaled<never>(-1, handleTop) },
      minimum: 0,
      reason: "The handle stands on the lowest panel.",
    }],
  };
  return { draw, handleTop };
}
