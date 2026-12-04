import type { AutoMovieArchetypeDevice } from "../../props/AutoMovieArchetypeDevice";
import { HandheldDevice } from "./HandheldDevice";

/*
 * The recipe values AutoMovieArchetypeDevice publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace DeviceRecipe {
  /* Saved device selectors in their catalogue order. */
  export const KINDS: readonly AutoMovieArchetypeDevice.Kind[] =
    HandheldDevice.KINDS;
}
