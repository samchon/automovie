import type { MotionInventory } from "../MotionInventory";

/** Carriage, gaits, ages, idles and lounging. */
export const buildingTopicInventory = {
  names: {
    AutoMovieMotionHumanAgeState: {
      elderlyCarefulTransitions: "elderlyCarefulTransitions",
      childPlayfulLocomotion: "childPlayfulLocomotion",
      sleeveTugged: "sleeveTugged",
      toddlerWalk: "toddlerWalk",
      plopDown: "plopDown",
    },
    AutoMovieMotionHumanIdle: {
      standing: "idleStanding",
      coldShiver: "coldShiver",
      seated: "idleSeated",
      leaning: "idleLeaning",
      lying: "idleLying",
      sofaLoungeSprawl: "sofaLoungeSprawl",
      curlUpWithPillow: "curlUpWithPillow",
      floorHugKnees: "floorHugKnees",
      officeChairSwivelLean: "officeChairSwivelLean",
    },
  },
  presets: [],
} as const satisfies MotionInventory.ITopic;
