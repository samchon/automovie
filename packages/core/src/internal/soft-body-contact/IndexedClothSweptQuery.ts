import type { IndexedClothFeature } from "./IndexedClothFeature";

/** Visit the slots from `firstSlot` whose bounds meet a feature's. */
export type IndexedClothSweptQuery = (
  feature: IndexedClothFeature,
  firstSlot: number,
  visit: (slot: number) => void,
) => void;
