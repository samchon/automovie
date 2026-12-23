import type { IAutoMovieMotionAgenda } from "../schedule/IAutoMovieMotionAgenda";

/**
 * Plan background actors' jobs at stations of bounded capacity, as an
 * `IAutoMovieMotionAgendaPlan`.
 *
 * The plan is fixed at preparation: it reads the agenda and the named
 * `agendaRoutes` binding once, and nothing live.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionAgendaCommand {
  /** The operation to lower. */
  readonly type: "agenda";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** The stations, actors and objects. */
  readonly agenda: IAutoMovieMotionAgenda;

  /** Name of the `agendaRoutes` binding its walks are planned with. */
  readonly routes: string;
}
