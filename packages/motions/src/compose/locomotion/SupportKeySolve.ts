import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { type ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import { type SupportContactPlace } from "../../internal/support-contacts/SupportContactPlace";

/*
 * The solver of one key.
 * Parameter preferred: The posture kept nearest.
 * Parameter from: The key before, the seed.
 * Parameter contacts: The contacts.
 * Parameter at: Each contact's target point.
 * Parameter label: The key's name, for the refusal.
 * Parameter swings: The targets of the parts stepping, which bear on nothing;
 * none when absent.
 * Parameter held: Whether the preceding transfer already established this
 * stance's preference and exact contact set.
 * Parameter stancePrefer: Whether `preferred` is the stance's own stated
 * posture (`prefer`), placed and turned for this stance; a foot set down
 * anew then takes its heading (`prepareSupportKeyHeels`).
 * Returns: The posture.
 * A `reach` refusal on `stances` when a placed contact
 * misses by more than `miss`.
 */
export type SupportKeySolve = (
  preferred: IAutoMovieMotionHumanPosture,
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly ISupportContactPlaced[],
  at: SupportContactPlace,
  label: string,
  swings?: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  held?: boolean,
  stancePrefer?: boolean,
) => IAutoMovieMotionHumanPosture;
