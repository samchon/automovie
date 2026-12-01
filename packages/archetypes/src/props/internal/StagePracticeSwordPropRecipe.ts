import type { StageBladeConstruction } from "./StageBladeConstruction";

/*
 * The recipe values AutoMovieArchetypeStagePracticeSwordProp publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace StagePracticeSwordPropRecipe {
  /*
   * The striking part as shares of the length from the handle's end: the
   * monouchi, from the nakayui binding at 0.77 to the tip (FIK, The Regulations
   * of Kendo Shiai and Shinpan, 2023 revision, Article 13: the datotsu-bu is
   * the jin-bu of the monouchi).
   */
  export const EDGE: StageBladeConstruction.Span = [0.77, 1];
}
