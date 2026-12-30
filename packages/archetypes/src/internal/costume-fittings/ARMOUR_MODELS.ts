import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { sum } from "../authored-measures/sum";
import { armourRecordDimensions } from "./armourRecordDimensions";

/**
 * Each kind's museum pieces, every figure of a model from the same piece: its
 * height or length, width and depth in metres and its weight in kilograms.
 *
 * A `null` depth is one the record does not give, which the author supplies.
 * Where a record lists a pair, the model is one of the two: gauntlet `p` of
 * 23199, the left vambrace of 24896, vambrace `h` of 35850, greave 27.159.10 of
 * 22970 and the right greave of 22276. Cuirass 22359 takes its taller backplate
 * for its height, and 23084 its breastplate's size and both plates' weight.
 *
 * @reference [The Metropolitan Museum of Art Collection API](https://collectionapi.metmuseum.org/public/collection/v1/objects/26453):
 *   the `dimensions` field of each numbered armour record, starting at 26453.
 */
export const ARMOUR_MODELS = {
  openHelmet: {
    met26453: armourRecordDimensions(0.241, 0.286, 0.337, 2.984),
    met25388: armourRecordDimensions(0.267, 0.235, 0.3937, 2.769),
  },
  closedHelmet: {
    met23232: armourRecordDimensions(0.292, 0.216, 0.286, 2.749),
    met26508: armourRecordDimensions(0.298, 0.222, 0.337, 2.656),
  },
  brimmedHelmet: {
    met26512: armourRecordDimensions(0.27, 0.2381, 0.343, 1.449),
    met21972: armourRecordDimensions(0.254, 0.232, 0.335, 1.701),
  },
  cuirass: {
    met22359: armourRecordDimensions(0.362, 0.305, null, 4.536),
    met23084: armourRecordDimensions(0.375, 0.375, 0.195, sum<never>(3.112, 2.34)),
  },
  mail: {
    met34324: armourRecordDimensions(0.915, 1.43, null, 9.0719),
    met22415: armourRecordDimensions(0.84, 1.32, null, 9.869),
    met633538: armourRecordDimensions(0.864, 1.448, null, 7.5206),
    met27635: armourRecordDimensions(0.81, 1.37, null, 5.562),
  },
  gauntlet: {
    met23255: armourRecordDimensions(0.294, 0.146, 0.159, 0.7938),
    met23256: armourRecordDimensions(0.21, 0.127, 0.124, 0.3005),
    met23199: armourRecordDimensions(0.267, 0.127, 0.111, 0.5812),
  },
  vambrace: {
    met24896: armourRecordDimensions(0.21, 0.114, 0.089, 0.351),
    met35850: armourRecordDimensions(0.461, 0.168, 0.132, 1.089),
  },
  greave: {
    met22970: armourRecordDimensions(0.353, 0.127, 0.114, 0.669),
    met22276: armourRecordDimensions(0.383, 0.117, 0.143, 0.854),
  },
} satisfies Readonly<
  Record<
    AutoMovieArchetypeArmour.Kind,
    Readonly<
      Record<string, AutoMovieArchetypeArmour.RecordSizes>
    >
  >
>;
