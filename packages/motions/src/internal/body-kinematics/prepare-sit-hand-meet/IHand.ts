import type { AutoMovieHumanSide } from "@automovie/interface";

import type {
  prepareMotionHumanAuditDepths,
} from "../../collider-audit/prepareMotionHumanAuditDepths";
import type { IRead } from "./IRead";

/**
 * The original ordered collider indices for one hand and its own thigh.
 */
export interface IHand {
  /**
   * The side the pair belongs to.
   */
  side: AutoMovieHumanSide;

  /**
   * The hand and digit collider part indices, in body order.
   */
  hands: readonly number[];

  /**
   * The upper leg collider part index.
   */
  thigh: number;

  /**
   * The depth reader of the thigh's shapes, at one placement of it.
   */
  inThigh: ReturnType<typeof prepareMotionHumanAuditDepths>;

  /**
   * The readings of each hand part against the thigh, in body order.
   */
  reads: readonly IRead[];
}
