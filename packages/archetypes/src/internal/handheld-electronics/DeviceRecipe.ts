import type { AutoMovieArchetypeDevice } from "../../props/AutoMovieArchetypeDevice";
import { KINDS as HANDHELD_DEVICE_KINDS } from "./HandheldDevice";

/*
 * The recipe values AutoMovieArchetypeDevice publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/* Saved device selectors in their catalogue order. */
const KINDS: readonly AutoMovieArchetypeDevice.Kind[] =
  HANDHELD_DEVICE_KINDS;

export const DeviceRecipe = {
  KINDS,
} as const;
