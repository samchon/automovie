import { AutoMovieArchetypeEquineBank } from "../../../animals/AutoMovieArchetypeEquineBank";
import { AutoMovieArchetypeEquineScramble } from "../../../animals/AutoMovieArchetypeEquineScramble";
import * as EquineEdge from "../../equine-body-placement/EquineEdge";
import * as EquineJump from "../../equine-flight/EquineJump";
import * as EquineLateral from "../../equine-body-placement/EquineLateral";

import type { IInstant } from "./IInstant";
import type { ISlide } from "./ISlide";

/**
 * Admit a reusable individual film-footwork plan and its authored timed cues.
 */
export interface IPlan {
  /*
   * Original trajectory leg numbers, zero-based, explicitly authored for
   * rein-back.
   */
  readonly backing: ReadonlySet<number>;
  /*
   * Additional named film-second cues owned by the authored technique.
   */
  readonly instants: readonly IInstant[];
  /*
   * Authored interval if the route ends with an arena slide.
   */
  readonly slide?: ISlide;
  /*
   * Admitted lateral figures, in leg order.
   */
  readonly lateral: readonly EquineLateral.IWindow[];
  /*
   * The admitted jump, when a leg names one.
   */
  readonly jump?: EquineJump.IRequest;
  /*
   * Admitted slides down steep banks, in leg order.
   */
  readonly bank: readonly AutoMovieArchetypeEquineBank.IWindow[];
  /*
   * Admitted scrambles up steep banks, in leg order.
   */
  readonly scramble: readonly AutoMovieArchetypeEquineScramble.IWindow[];
  /*
   * The bank faces' edges, whose crossing pitches the trunk along its
   * support.
   */
  readonly edges: readonly EquineEdge.IEdge[];
  /*
   * The root's trajectory distance at a film second.
   */
  readonly distance: (t: number) => number;
}
