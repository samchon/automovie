import type { IStagePeriodGunConstructionProfile } from "./IStagePeriodGunConstructionProfile";

/**
 * The Metropolitan Museum of Art 1974.10, Carl Stiegele, Munich, percussion
 * rifle, ca. 1865, steel, walnut, gold, glass and silver: "L. 43 3/8 in. (110.2
 * cm); L. of barrel 27 5/8 in. (70.2 cm); Cal. .45 in. (11.4 mm); Wt. 8 lb. 1
 * oz. (3657.1 g)", Rogers Fund, 1974, not public domain, no primary image in
 * the open record (collectionapi.metmuseum.org object 27294, read 2026-11-21).
 * The record gives no stock depth or width, barrel wall or length of pull, so
 * those are authored; the bore is its calibre.
 */
export const STAGE_PERCUSSION_RIFLE_PROFILE: Readonly<IStagePeriodGunConstructionProfile> = {
  name: "stage percussion rifle",
  record:
    "Met 1974.10: overall 110.2 cm, barrel 70.2 cm, calibre 11.4 mm and mass 3657.1 g read; stock depth and width and the rest of the build authored",
  sizes: {
    overall: 1.102,
    barrel: 0.702,
    depth: 0.12,
    width: 0.045,
    mass: 3.6571,
  },
  build: {
    chamfer: 0.12,
    radius: 0.0114 / 2 + 0.008,
    bore: 0.0114,
    plug: 0.03,
    pull: 0.35,
    butt: 0.06,
    handRoom: 0.12,
    comb: 0.02,
    density: 0.6,
    wristRadius: 0.018,
    wristDrop: 0.02,
    gripDrop: 0.015,
    gripLength: 0.09,
    foreWidth: 0.6,
    foreDrop: 0.0375,
    foreShort: 0.08,
    foreHold: 0.04,
    foreAt: 0.4,
    slingBack: 0.07,
    // Its top stands in the wrist, whose underside lies 31 mm below the barrel's line.
    triggerDrop: 0.038,
    trigger: { width: 0.008, height: 0.02, depth: 0.006 },
    triggerTravel: 0.006,
    release: 0.5,
    woodColor: "#6b4a2f",
    steelColor: "#55595f",
  },
};
