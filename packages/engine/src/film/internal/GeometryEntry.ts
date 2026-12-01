import {
  IAutoMovieBuiltEnvironment,
  IAutoMoviePropSpec,
  IAutoMovieStageSetPiece,
} from "@automovie/interface";
import type { IAutoMovieViolationCollector } from "@automovie/interface";

export type GeometryEntry = [
  {
    /*
     * Every registry entry in declaration order, with what the registry gate
     * resolved for it.
     */
    entries: readonly {
      /*
       * The registry's prop.
       */
      prop: IAutoMoviePropSpec;

      /*
       * Its index in the registry, for violation paths.
       */
      index: number;

      /*
       * The one set piece staging it, or `undefined` when zero or several do.
       */
      piece: IAutoMovieStageSetPiece | undefined;

      /*
       * Whether `forgeProp` accepted it.
       */
      forged: boolean;

      /*
       * Whether its node is declared once.
       */
      unique: boolean;

      /*
       * The uniquely declared environment of its `in-space` target, or `null`.
       */
      located: IAutoMovieBuiltEnvironment | null;
    }[];

    /*
     * Built environments by id, holding only ids declared exactly once.
     */
    environments: ReadonlyMap<string, IAutoMovieBuiltEnvironment>;

    /*
     * Collector the violations are appended to.
     */
    out: IAutoMovieViolationCollector;
  },
][0]["entries"][number];
