import type { AutoMovieArchetypeWashingMachine } from "../../models/architecture/interior/AutoMovieArchetypeWashingMachine";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";

/** Authored colors of a washing machine; none was matched to a product. */
export const WASHER_COLORS: Readonly<
  Record<AutoMovieArchetypeWashingMachine.Colored, string>
> = {
  body: APPLIANCE_LOOK.white,
  dark: APPLIANCE_LOOK.dark,
  metal: APPLIANCE_LOOK.metal,
  ring: "#c9ccd1",
};
