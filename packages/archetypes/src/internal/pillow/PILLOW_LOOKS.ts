import type { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";

/** What each kind is called and its cover's color where its author says nothing. */
export const PILLOW_LOOKS: Readonly<
  Record<
    AutoMovieArchetypePillow.Kind,
    Readonly<{ name: string; color: string }>
  >
> = {
  bed: { name: "bed pillow", color: "#eef0f4" },
  throwCushion: { name: "throw cushion", color: "#8f6f9f" },
};
