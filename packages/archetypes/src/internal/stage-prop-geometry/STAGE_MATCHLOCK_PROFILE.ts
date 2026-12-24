import type { IStagePeriodGunConstructionProfile } from "./IStagePeriodGunConstructionProfile";

/**
 * A German matchlock gun of the late 16th century.
 *
 * Its mass and its whole build are authored.
 *
 * @reference Detroit Institute of Arts 53.220, Matchlock Gun,
 *   https://dia.org/collection/matchlock-gun/31695: the overall 14.2 x 7.1 x 114
 *   cm and the barrel's 81.1 cm.
 */
export const STAGE_MATCHLOCK_PROFILE: Readonly<IStagePeriodGunConstructionProfile> = {
  name: "stage matchlock",
  record:
    "DIA 53.220: overall 114 cm, barrel 81.1 cm, depth 14.2 cm and width 7.1 cm read; mass and build authored",
  sizes: {
    overall: 1.14,
    barrel: 0.811,
    depth: 0.142,
    width: 0.071,
    mass: 4.5,
  },
  build: {
    chamfer: 0.12,
    radius: 0.013,
    bore: 0.016,
    plug: 0.03,
    pull: 0.34,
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
    triggerDrop: 0.045,
    trigger: { width: 0.008, height: 0.02, depth: 0.006 },
    triggerTravel: 0.006,
    release: 0.5,
    woodColor: "#6b4a2f",
    steelColor: "#55595f",
  },
};
