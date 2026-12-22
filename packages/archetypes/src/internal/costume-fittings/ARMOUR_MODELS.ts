import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { armourRecordDimensions } from "./armourRecordDimensions";

/**
 * Each kind's museum pieces, every figure of a model from the same piece: its
 * height or length, width and depth in centimetres and its weight in grams.
 *
 * A `null` depth is one the record does not give, which the author supplies.
 * Where a record lists a pair, the model is one of the two: gauntlet `p` of
 * 23199, the left vambrace of 24896, vambrace `h` of 35850, greave 27.159.10 of
 * 22970 and the right greave of 22276. Cuirass 22359 takes its taller backplate
 * for its height, and 23084 its breastplate's size and both plates' weight.
 *
 * @reference The Metropolitan Museum of Art Collection API, the `dimensions`
 *   field of the record named by each model's number,
 *   https://collectionapi.metmuseum.org/public/collection/v1/objects/26453
 *   being the first.
 */
export const ARMOUR_MODELS: Readonly<{
  [K in AutoMovieArchetypeArmour.Kind]: Readonly<
    Record<
      AutoMovieArchetypeArmour.IKindModels[K],
      Readonly<Partial<Record<AutoMovieArchetypeArmour.Dimension, number>>>
    >
  >;
}> = {
  openHelmet: {
    met26453: armourRecordDimensions(24.1, 28.6, 33.7, 2984),
    met25388: armourRecordDimensions(26.7, 23.5, 39.37, 2769),
  },
  closedHelmet: {
    met23232: armourRecordDimensions(29.2, 21.6, 28.6, 2749),
    met26508: armourRecordDimensions(29.8, 22.2, 33.7, 2656),
  },
  brimmedHelmet: {
    met26512: armourRecordDimensions(27, 23.81, 34.3, 1449),
    met21972: armourRecordDimensions(25.4, 23.2, 33.5, 1701),
  },
  cuirass: {
    met22359: armourRecordDimensions(36.2, 30.5, null, 4536),
    met23084: armourRecordDimensions(37.5, 37.5, 19.5, 3112 + 2340),
  },
  mail: {
    met34324: armourRecordDimensions(91.5, 143, null, 9071.9),
    met22415: armourRecordDimensions(84, 132, null, 9869),
    met633538: armourRecordDimensions(86.4, 144.8, null, 7520.6),
    met27635: armourRecordDimensions(81, 137, null, 5562),
  },
  gauntlet: {
    met23255: armourRecordDimensions(29.4, 14.6, 15.9, 793.8),
    met23256: armourRecordDimensions(21, 12.7, 12.4, 300.5),
    met23199: armourRecordDimensions(26.7, 12.7, 11.1, 581.2),
  },
  vambrace: {
    met24896: armourRecordDimensions(21, 11.4, 8.9, 351),
    met35850: armourRecordDimensions(46.1, 16.8, 13.2, 1089),
  },
  greave: {
    met22970: armourRecordDimensions(35.3, 12.7, 11.4, 669),
    met22276: armourRecordDimensions(38.3, 11.7, 14.3, 854),
  },
};
