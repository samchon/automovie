import type { MotionInventory } from "../MotionInventory";

/** Vehicles, transit, weather, terrain and assistive devices. */
export const wornTopicInventory = {
  names: {},
  presets: [],
} as const satisfies MotionInventory.ITopic;
