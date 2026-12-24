import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";

/** What each kind of glove is called and which stalls its fingers lie in. */
export const GLOVE_FORMS: Readonly<
  Record<
    AutoMovieArchetypeGlove.Kind,
    {
      readonly name: string;
      readonly stalls: readonly AutoMovieArchetypeGlove.IStall[];
    }
  >
> = {
  fielder: {
    name: "fielder's glove",
    stalls: [
      { id: "index", length: "length" },
      { id: "middle", length: "middleLength" },
      { id: "ring", length: "ringLength" },
      { id: "little", length: "littleLength" },
    ],
  },
  catcher: {
    name: "catcher's mitt",
    stalls: [{ id: "fingers", length: "length" }],
  },
};
