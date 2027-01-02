import type { AutoMovieArchetypeMakeupItem } from "../../../templates/props/AutoMovieArchetypeMakeupItem";

export const MAKEUP_ITEM_BUILDS: Readonly<{ makeupBrush: AutoMovieArchetypeMakeupItem.IBrushBuild; mascaraWand: AutoMovieArchetypeMakeupItem.IWandBuild }> = {
  makeupBrush: { belly: 0.6 },
  mascaraWand: { belly: 0.5, tip: 0.4, end: { radius: 0.8, length: 0.1 }, root: 0.05 },
};
