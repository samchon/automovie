import type { AutoMovieArchetypeRefrigerator } from "../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";

/** Authored colors of a fridge-freezer; none was matched to a product. */
export const REFRIGERATOR_COLORS: Readonly<
  Record<AutoMovieArchetypeRefrigerator.Colored, string>
> = {
  body: APPLIANCE_LOOK.white,
  metal: APPLIANCE_LOOK.metal,
  shelf: "#cfe3e8",
};
