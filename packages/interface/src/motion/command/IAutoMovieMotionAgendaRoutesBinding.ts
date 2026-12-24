import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerReference,
} from "../../compiler";
import type { IAutoMovieMotionAgendaRoutes } from "../schedule/IAutoMovieMotionAgendaRoutes";

/**
 * The places and walkers an agenda command plans its walks with.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionAgendaRoutesBinding {
  /** The input category. */
  readonly type: "agendaRoutes";

  /** Name in the binding environment. */
  readonly name: string;

  /** The compiler reads the selected environment's walkable regions and routes. */
  readonly environment: IAutoMovieCompilerReference<"environment">;

  /** Mechanisms of the environment that move, on the agenda's clock; none when absent. */
  readonly states?: readonly IAutoMovieCompilerEnvironment.IState[];
  readonly value: Omit<IAutoMovieMotionAgendaRoutes, "scene">;
}
