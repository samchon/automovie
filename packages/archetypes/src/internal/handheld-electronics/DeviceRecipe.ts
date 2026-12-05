import type { AutoMovieArchetypeDevice } from "../../props/AutoMovieArchetypeDevice";
import { HANDHELD_DEVICE_KINDS } from "./HANDHELD_DEVICE_KINDS";

/** Saved device selectors in their catalogue order. */
const KINDS: readonly AutoMovieArchetypeDevice.Kind[] =
  HANDHELD_DEVICE_KINDS;

/**
 * The recipe values `AutoMovieArchetypeDevice` publishes. Its builders read
 * them here, so no builder imports the owner that imports it.
 */
export const DeviceRecipe = {
  KINDS,
} as const;
