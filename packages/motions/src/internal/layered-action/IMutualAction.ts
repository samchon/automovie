import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedTiming,
} from "@automovie/interface";

import type { ILayeredAction } from "./ILayeredAction";

/**
 * One role's part in an act that several performers time together.
 *
 * @template Instant The instants the phases name.
 */
export interface IMutualAction<Instant extends string>
  extends Omit<ILayeredAction<Instant>, "partners" | "timing"> {
  /** The act, this role and the phases of every role, the same for all of them. */
  timing: Omit<
    IAutoMovieMotionHumanAgreedTiming<Exclude<Instant, "start" | "end">, string>,
    "type"
  >;

  /** The other performers and their roles. */
  partners: readonly IAutoMovieMotionHumanActionContext.IPartner[];
}
