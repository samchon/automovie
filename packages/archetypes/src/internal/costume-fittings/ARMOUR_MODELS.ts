import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { armourRecordDimensions } from "./armourRecordDimensions";

/**
 * Each kind's read pieces whole, the default first, as the Metropolitan
 * Museum's records give them (H, W, D, Wt.;
 * https://collectionapi.metmuseum.org/public/collection/v1/objects/{id}):
 *
 * - Open helmets: sallets 26453 (24.1, 28.6, 33.7 cm, 2984 g) and 25388 (26.7,
 *   23.5, 39.37 cm, 2769 g);
 * - Closed helmets: armet 23232 (29.2, 21.6, 28.6 cm, 2749 g) and close-helmet
 *   26508 (29.8, 22.2, 33.7 cm, 2656 g);
 * - Brimmed helmets: cabassets 26512 (27, 23.81, 34.3 cm, 1449 g) and 21972
 *   (25.4, 23.2, 33.5 cm, 1701 g);
 * - Cuirasses: 22359, breast and back 35.6 and 36.2 cm high, 30.5 cm wide, 4536
 *   g, its depth not stated, taken as its width; 23084's breastplate 37.5 x
 *   37.5 x 19.5 cm, 3112 g, with its backplate's 2340 g;
 * - Mail shirts: 34324 (91.5 cm long, 143 cm wide, 9071.9 g), 22415 (84, 132,
 *   9869 g), 633538 (86.4, 144.8, 7520.6 g) and 27635 (81, 137, 5562 g),
 *   their depth not stated, taken as their chest's;
 * - Gauntlets: 23255 (29.4, 14.6, 15.9 cm, 793.8 g), 23256 (21, 12.7, 12.4 cm,
 *   300.5 g), 23199 (26.7, 12.7, 11.1 cm, 581.2 g);
 * - Vambraces: 24896 (21, 11.4, 8.9 cm, 351 g) and 35850 (46.1, 16.8, 13.2 cm,
 *   1089 g);
 * - Greaves: 22970 (35.3, 12.7, 11.4 cm, 669 g) and 22276 (38.3, 11.7, 14.3 cm,
 *   854 g).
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
    met22359: armourRecordDimensions(36.2, 30.5, 30.5, 4536),
    met23084: armourRecordDimensions(
      37.5,
      37.5,
      19.5,
      3112 + 2340,
    ),
  },
  mail: {
    met34324: armourRecordDimensions(91.5, 143, 62, 9071.9),
    met22415: armourRecordDimensions(84, 132, 62, 9869),
    met633538: armourRecordDimensions(86.4, 144.8, 62, 7520.6),
    met27635: armourRecordDimensions(81, 137, 62, 5562),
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
