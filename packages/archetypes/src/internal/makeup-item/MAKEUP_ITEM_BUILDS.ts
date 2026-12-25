import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";

/** The builds of a brush and a wand. All of it is authored: none was measured. */
export const MAKEUP_ITEM_BUILDS: AutoMovieArchetypeMakeupItem.IBuilds = {
  makeupBrush: { belly: 0.6 },
  mascaraWand: {
    belly: 0.5,
    tip: 0.4,
    end: { radius: 0.8, length: 0.1 },
    root: 0.05,
  },
};
