import type { AutoMovieArchetypeRange } from "../../models/architecture/interior/AutoMovieArchetypeRange";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";

/** Authored colors of a range; none was matched to a product. */
export const RANGE_COLORS: Readonly<
  Record<AutoMovieArchetypeRange.Colored, string>
> = {
  body: APPLIANCE_LOOK.white,
  dark: APPLIANCE_LOOK.dark,
  metal: APPLIANCE_LOOK.metal,
  knob: "#55595f",
};
