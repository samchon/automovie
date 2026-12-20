import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
} from "@automovie/interface";

/** Prepared model observation context for reading one archetype measure. */
export interface IArchetypeObservation {
  readonly compiler: Pick<AutoMovieCompiler, "model">;
  readonly publication: IAutoMovieModelPublication;
  readonly reader: IAutoMovieModelReader;
  readonly state: IAutoMovieModelReader.IState;
}
