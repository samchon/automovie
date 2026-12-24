import type { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";

/** Authored colors of a microwave; none was matched to a product. */
export const MICROWAVE_COLORS: Readonly<
  Record<AutoMovieArchetypeMicrowave.Colored, string>
> = {
  body: APPLIANCE_LOOK.white,
  dark: APPLIANCE_LOOK.dark,
  metal: APPLIANCE_LOOK.metal,
  key: APPLIANCE_LOOK.white,
};
