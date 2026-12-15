import { AutoMovieArchetypeEquineBank } from "../../animals/equine/AutoMovieArchetypeEquineBank";
import { AutoMovieArchetypeEquineScramble } from "../../animals/equine/AutoMovieArchetypeEquineScramble";
import type { IEquineEdgeEdge } from "../equine-body-placement/IEquineEdgeEdge";
import type { IEquineLateralWindow } from "../equine-body-placement/IEquineLateralWindow";
import type { IEquineJumpRequest } from "../equine-flight/IEquineJumpRequest";
import type { IEquineFootworkInstant } from "./IEquineFootworkInstant";
import type { IEquineFootworkSlide } from "./IEquineFootworkSlide";

/**
 * Admit a reusable individual film-footwork plan and its authored timed cues.
 */
export interface IEquineFootworkPlan {
  /**
   * Original trajectory leg numbers, zero-based, explicitly authored for
   * rein-back.
   */
  readonly backing: ReadonlySet<number>;
  /**
   * Additional named film-second cues owned by the authored technique.
   */
  readonly instants: readonly IEquineFootworkInstant[];
  /**
   * Authored interval if the route ends with an arena slide.
   */
  readonly slide?: IEquineFootworkSlide;
  /**
   * Admitted lateral figures, in leg order.
   */
  readonly lateral: readonly IEquineLateralWindow[];
  /**
   * The admitted jump, when a leg names one.
   */
  readonly jump?: IEquineJumpRequest;
  /**
   * Admitted slides down steep banks, in leg order.
   */
  readonly bank: readonly AutoMovieArchetypeEquineBank.IWindow[];
  /**
   * Admitted scrambles up steep banks, in leg order.
   */
  readonly scramble: readonly AutoMovieArchetypeEquineScramble.IWindow[];
  /**
   * The bank faces' edges, whose crossing pitches the trunk along its
   * support.
   */
  readonly edges: readonly IEquineEdgeEdge[];
  /**
   * The root's trajectory distance at a film second.
   */
  readonly distance: (t: number) => number;
}
