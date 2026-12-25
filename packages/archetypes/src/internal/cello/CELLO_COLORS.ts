import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { BOWED_COLORS } from "../stringed-instruments/BOWED_COLORS";

/** Authored colors of a cello; none was matched to a product. */
export const CELLO_COLORS: Readonly<
  Record<AutoMovieArchetypeCello.Colored, string>
> = { ...BOWED_COLORS, endpin: "#b9bcc2" };
