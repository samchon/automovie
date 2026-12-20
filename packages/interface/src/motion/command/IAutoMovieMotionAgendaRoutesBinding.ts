import type { IAutoMovieMotionAgendaRoutes } from "../schedule/IAutoMovieMotionAgendaRoutes";
import type { IAutoMovieCompilerReference } from "../../compiler";

/** The places and walkers an agenda command plans its walks with. */
export interface IAutoMovieMotionAgendaRoutesBinding {
  /** The input category. */
  readonly type: "agendaRoutes";

  /** Name in the binding environment. */
  readonly name: string;

  /** The compiler reads the selected environment's walkable regions and routes. */
  readonly environment: IAutoMovieCompilerReference<"environment">;
  readonly value: Omit<IAutoMovieMotionAgendaRoutes, "environment">;
}
