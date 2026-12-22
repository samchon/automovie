import type { MotionInventory } from "../MotionInventory";

/** Carriage, gaits, ages, idles and lounging. */
export const buildingTopicInventory = {
  names: {},
  presets: [],
} as const satisfies MotionInventory.ITopic;
