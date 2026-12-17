import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieMotionHumanFlight } from "../human/templates/locomotion/IAutoMovieMotionHumanFlight";

/** Plant the landing feet and absorb the incoming motion. */
export interface IAutoMovieMotionHumanPartFlightLand<
  Instant extends string = string,
> {
  /** Bind the operation only after its prerequisites succeed. */
  readonly type: "flightLand";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanFlight.ILand<Instant>, "phases">;

  /** Prior clock findings to prepend once to the landing, including any refusal. */
  readonly timing?: { readonly warnings?: readonly IAutoMovieMotionError[] };
}
