import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { type ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import { type SupportContactPlace } from "../../internal/support-contacts/SupportContactPlace";
import type { SupportFloorLaid } from "../../internal/support-contacts/SupportFloorLaid";
import type { SupportStepLocated } from "./SupportStepLocated";

/*
 * One step of the support sequence.
 */
export interface ISupportStepProps {
  /*
   * The stance's index.
   */
  index: number;

  /*
   * The posture of the key before, the step's start.
   */
  before: IAutoMovieMotionHumanPosture;

  /*
   * The floor places laid so far.
   */
  laid: SupportFloorLaid;

  /*
   * The contacts that set down anew.
   */
  moved: readonly ISupportContactPlaced[];

  /*
   * The contact a moved one leaves.
   */
  from: (contact: ISupportContactPlaced) => ISupportContactPlaced;

  /*
   * The contacts that bear through the step.
   */
  kept: readonly ISupportContactPlaced[];

  /*
   * The stance's new contacts.
   */
  added: readonly ISupportContactPlaced[];

  /*
   * The stance it arrives at.
   */
  stance: IAutoMovieMotionHumanSupport.IStance;

  /*
   * The places of the key before.
   */
  old: SupportStepLocated;

  /*
   * The places of the arriving stance.
   */
  located: SupportStepLocated;

  /*
   * The preferred posture over a key of the stance the step leaves, and of the
   * one it arrives at, by their places.
   */
  leaving: SupportStepPreferred;
  arriving: SupportStepPreferred;

  /*
   * Seconds since the start at the step's start.
   */
  time: number;

  /*
   * The move's seconds.
   */
  move: number;
}

/*
 * A stance's preferred posture over a key, by its places.
 */
type SupportStepPreferred = (
  from: IAutoMovieMotionHumanPosture,
  place: SupportContactPlace,
) => IAutoMovieMotionHumanPosture;
