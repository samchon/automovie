import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

/** The sizes each kind has beside its reference: its author's or its model's. */
export const STORAGE_OPEN: Readonly<
  Record<
    AutoMovieArchetypeStorage.Kind,
    Readonly<{
      /** What the author measures. */
      stated: readonly AutoMovieArchetypeStorage.Dimension[];

      /** What a named model fixes and a `specimen` states. */
      modelled: readonly AutoMovieArchetypeStorage.Dimension[];
    }>
  >
> = {
  wardrobe: { stated: ["height", "mass"], modelled: ["swing"] },
  chest: { stated: ["height", "mass"], modelled: ["travel"] },
  filingCabinet: { stated: ["mass"], modelled: [] },
  locker: { stated: ["mass"], modelled: ["width", "depth"] },
  bookcase: { stated: ["mass"], modelled: [] },
};
