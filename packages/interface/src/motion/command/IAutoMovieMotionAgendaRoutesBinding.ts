import type { IAutoMovieMotionAgendaRoutes } from "../schedule/IAutoMovieMotionAgendaRoutes";

/** The places and walkers an agenda command plans its walks with. */
export interface IAutoMovieMotionAgendaRoutesBinding {
  /** The input category. */
  readonly type: "agendaRoutes";

  /** Name in the binding environment. */
  readonly name: string;

  /** Finite revision. Advance it whenever the environment, places or walkers change. */
  readonly generation: number;

  /** Read once at preparation; keep it unchanged while the plan is in use. */
  readonly value: IAutoMovieMotionAgendaRoutes;
}
