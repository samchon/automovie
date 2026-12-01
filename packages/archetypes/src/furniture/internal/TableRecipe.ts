import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeTable } from "../AutoMovieArchetypeTable";
import { TABLE_BANDS } from "../constants/TABLE_BANDS";

/*
 * The recipe values AutoMovieArchetypeTable publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace TableRecipe {
  /*
   * The band of each free dimension, by kind: every dimension's, except a
   * service counter's length and a pupil desk's height, which are picked from
   * `SIZES`.
   */
  export const BANDS: Readonly<
    Record<
      Exclude<AutoMovieArchetypeTable.Kind, "serviceCounter" | "pupilDesk">,
      Readonly<
        Record<AutoMovieArchetypeTable.Dimension, IAutoMovieArchetypeBand>
      >
    > & {
      serviceCounter: Readonly<
        Record<
          Exclude<AutoMovieArchetypeTable.Dimension, "length">,
          IAutoMovieArchetypeBand
        >
      >;
      pupilDesk: Readonly<
        Record<
          Exclude<AutoMovieArchetypeTable.Dimension, "height">,
          IAutoMovieArchetypeBand
        >
      >;
    }
  > = TABLE_BANDS;
}
