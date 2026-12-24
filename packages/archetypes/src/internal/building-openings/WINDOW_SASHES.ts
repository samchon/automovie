import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";

/**
 * The side of the opening that each kind's two sashes share, over which one slides, or
 * `null` for one sash that fills the opening and swings.
 */
export const WINDOW_SASHES: Readonly<
  Record<AutoMovieArchetypeWindow.Kind, "width" | "height" | null>
> = { casement: null, hung: "height", sliding: "width" };
