import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { kindsOf } from "../authored-measures/kindsOf";

/**
 * The ball and puck kinds, in the order a caller reads them.
 */
export const BALL_BUILD_KINDS: readonly AutoMovieArchetypeBall.Kind[] = kindsOf<AutoMovieArchetypeBall.Kind>(
  {
    football: true,
    futsal: true,
    basketball: true,
    volleyball: true,
    handball: true,
    tennis: true,
    tableTennis: true,
    padel: true,
    squash: true,
    baseball: true,
    softball: true,
    golf: true,
    cricket: true,
    bowling: true,
    pool: true,
    rugby: true,
    americanFootball: true,
    fieldHockey: true,
    lacrosse: true,
    puck: true,
  },
);
