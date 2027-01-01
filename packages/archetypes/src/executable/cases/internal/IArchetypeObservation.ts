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
  /** Occurrence prefix when a single child supplies the entire model's draw. */
  readonly drawPath?: string;

  /** The model or its state has a fault, so a read is taken beside its findings. */
  readonly faulty: boolean;
}
