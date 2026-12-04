import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { AutoMovieArchetypeArmourData } from "./AutoMovieArchetypeArmourData";

/*
 * The recipe values AutoMovieArchetypeArmour publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace ArmourRecipe {
  /* Uses metres for lengths and kilograms for mass in bands and records. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeArmour.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    height: "m",
    width: "m",
    depth: "m",
    thickness: "m",
    pad: "m",
    mass: "kg",
  };

  /*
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
  export const MODELS: Readonly<{
    [K in AutoMovieArchetypeArmour.Kind]: Readonly<
      Record<
        AutoMovieArchetypeArmour.IKindModels[K],
        Readonly<Partial<Record<AutoMovieArchetypeArmour.Dimension, number>>>
      >
    >;
  }> = {
    openHelmet: {
      met26453: AutoMovieArchetypeArmourData.read(24.1, 28.6, 33.7, 2984),
      met25388: AutoMovieArchetypeArmourData.read(26.7, 23.5, 39.37, 2769),
    },
    closedHelmet: {
      met23232: AutoMovieArchetypeArmourData.read(29.2, 21.6, 28.6, 2749),
      met26508: AutoMovieArchetypeArmourData.read(29.8, 22.2, 33.7, 2656),
    },
    brimmedHelmet: {
      met26512: AutoMovieArchetypeArmourData.read(27, 23.81, 34.3, 1449),
      met21972: AutoMovieArchetypeArmourData.read(25.4, 23.2, 33.5, 1701),
    },
    cuirass: {
      met22359: AutoMovieArchetypeArmourData.read(36.2, 30.5, 30.5, 4536),
      met23084: AutoMovieArchetypeArmourData.read(
        37.5,
        37.5,
        19.5,
        3112 + 2340,
      ),
    },
    mail: {
      met34324: AutoMovieArchetypeArmourData.read(91.5, 143, 62, 9071.9),
      met22415: AutoMovieArchetypeArmourData.read(84, 132, 62, 9869),
      met633538: AutoMovieArchetypeArmourData.read(86.4, 144.8, 62, 7520.6),
      met27635: AutoMovieArchetypeArmourData.read(81, 137, 62, 5562),
    },
    gauntlet: {
      met23255: AutoMovieArchetypeArmourData.read(29.4, 14.6, 15.9, 793.8),
      met23256: AutoMovieArchetypeArmourData.read(21, 12.7, 12.4, 300.5),
      met23199: AutoMovieArchetypeArmourData.read(26.7, 12.7, 11.1, 581.2),
    },
    vambrace: {
      met24896: AutoMovieArchetypeArmourData.read(21, 11.4, 8.9, 351),
      met35850: AutoMovieArchetypeArmourData.read(46.1, 16.8, 13.2, 1089),
    },
    greave: {
      met22970: AutoMovieArchetypeArmourData.read(35.3, 12.7, 11.4, 669),
      met22276: AutoMovieArchetypeArmourData.read(38.3, 11.7, 14.3, 854),
    },
  };

  /*
   * A plate piece's glance angle, degrees from the plate's normal, a
   * provisional value: Peter Jones's long bodkin against 1.5 mm mild steel
   * "penetrated perhaps 2 mm beyond the inner surface of the plate and then
   * broke while the rest of the arrow ricocheted" at 60 degrees and ricocheted
   * at 70 (Hardy, Longbow, as quoted at
   * https://willscommonplacebook.blogspot.com/2007/02/glancing-blows-and-armor-penetration.html,
   * not read at the book), the prototype publishes 60 degrees from this quoted
   * trial, not a universal critical angle. Williams's table of the energy to
   * defeat mild steel at an angle (The Knight and the Blast Furnace, 2003,
   * quoted there), rising to twice the square-on energy at 60 degrees, and
   * Hinsley's 30-degree strikes (The Historian, 2015, pp. 31-32) give no glance
   * angle. Searched for #3500 without a primary figure: Jones 1992 (Materials
   * Characterization 29) and the DTIC report ADA030268 on spheres ricocheting
   * from thin plates (unreadable). Magier et al. 2017, DOI
   * 10.5604/01.3001.0010.5152, uses two specific 96 g arrow types against 2 mm
   * steel in finite-element simulations and reports ricochet near 52 degrees;
   * those specimen-specific outcomes do not establish a universal cutoff
   * (author-hosted primary PDF,
   * https://www.researchgate.net/profile/Pawel-Zochowski/publication/320288999_NUMERICAL_ANALYSIS_OF_ENGLISH_BOWS_USED_IN_BATTLE_OF_CRECY/links/59ef29ae458515ec0c7a1284/NUMERICAL-ANALYSIS-OF-ENGLISH-BOWS-USED-IN-BATTLE-OF-CRECY.pdf).
   */
  export const GLANCE: number = 60;

  /*
   * The band of each free dimension a piece's record leaves, by kind: the
   * plate's thickness, a breastplate's band applied to the thinner limb plates,
   * provisional for them, and a helmet's padding.
   */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeArmour.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeArmour.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = {
    openHelmet: {
      thickness: AutoMovieArchetypeArmourData.thickness,
      pad: AutoMovieArchetypeArmourData.pad,
    },
    closedHelmet: {
      thickness: AutoMovieArchetypeArmourData.thickness,
      pad: AutoMovieArchetypeArmourData.pad,
    },
    brimmedHelmet: {
      thickness: AutoMovieArchetypeArmourData.thickness,
      pad: AutoMovieArchetypeArmourData.pad,
    },
    cuirass: { thickness: AutoMovieArchetypeArmourData.thickness },
    mail: {},
    gauntlet: {
      thickness: {
        ...AutoMovieArchetypeArmourData.thickness,
        provisional: true,
      },
    },
    vambrace: {
      thickness: {
        ...AutoMovieArchetypeArmourData.thickness,
        provisional: true,
      },
    },
    greave: {
      thickness: {
        ...AutoMovieArchetypeArmourData.thickness,
        provisional: true,
      },
    },
  };
}
