import type { AutoMovieArchetypeStorage } from "../../../furniture/AutoMovieArchetypeStorage";

/**
 * The name each kind's model carries.
 */
export const NAMES: Readonly<Record<AutoMovieArchetypeStorage.Kind, string>> = {
  wardrobe: "wardrobe",
  chest: "chest of drawers",
  filingCabinet: "filing cabinet",
  locker: "locker",
  bookcase: "bookcase",
};
