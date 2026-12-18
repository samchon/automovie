import type { IEquineIndices } from "./IEquineIndices";

/**
 * V. Eisenmann's withers-height indices, from Willoughby 1974 and her own data
 * (https://vera-eisenmann.com/withers-height-estimations?lang=en, CC BY-SA
 * 4.0): the small ponies' and the donkeys'.
 *
 * The sheet does not give its sample sizes, how each bone was measured, or a
 * value for any single breed. Its third metatarsal is without the tarsus that
 * this model's hind cannon includes, and its first phalanx is one bone of the
 * digit, which this model measures whole, so neither is used; it gives no trunk.
 * Mules have no row.
 */
export const EQUINE_INDICES: Readonly<
  Record<"smallPony" | "donkey", IEquineIndices>
> = {
  smallPony: {
    humerus: 4.72,
    femur: 3.46,
    radius: 4.12,
    tibia: 3.88,
    metacarpal: 6.24,
  },
  donkey: {
    humerus: 4.81,
    femur: 3.5,
    radius: 3.94,
    tibia: 3.71,
    metacarpal: 5.78,
  },
};
