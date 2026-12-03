import { KeyboardHardware } from "./KeyboardHardware";

/*
 * The recipe values AutoMovieArchetypeKeyboard publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace KeyboardRecipe {
  /* The original saved kind order. */
  export const KINDS: typeof KeyboardHardware.KINDS = KeyboardHardware.KINDS;
}
