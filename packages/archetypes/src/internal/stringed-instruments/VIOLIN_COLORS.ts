import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { BOWED_COLORS } from "./BOWED_COLORS";

/** Authored colors of a violin; none was matched to a product. */
export const VIOLIN_COLORS: Readonly<
  Record<AutoMovieArchetypeViolin.Colored, string>
> = { ...BOWED_COLORS, endButton: "#1f1a17" };
