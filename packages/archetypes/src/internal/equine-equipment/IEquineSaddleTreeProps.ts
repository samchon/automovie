import type { IAutoMovieAffordance } from "@automovie/interface";

import type { IQuadrupedAttachmentsBarrel } from "../quadruped-equipment/IQuadrupedAttachmentsBarrel";

/*
 * The neutral tree's authored dimensions, in model-local metres.
 */
/**
 * Installing the tree from the horse's measured back and saddle envelope.
 */
export interface IEquineSaddleTreeProps {
  /**
   * Seat size midpoint along the back.
   */
  centre: number;
  /**
   * The existing seat datum, above the model floor.
   */
  top: number;
  /**
   * Nominal nail-to-cantle seat size.
   */
  length: number;
  /**
   * Longitudinal position of the stirrup bar, below the narrow twist.
   */
  bar: number;
  /**
   * Existing outer grip position of a trick saddle, when fitted.
   */
  trickGripHalf: number | undefined;
  /**
   * The treads the rider's feet rest in, by the rider's side
   * (`IAutoMovieAffordance.footrests`): the stirrups the saddle hangs.
   */
  footrests: NonNullable<IAutoMovieAffordance["footrests"]>;
  /**
   * Actual rendered barrel.
   */
  barrel: IQuadrupedAttachmentsBarrel;
  /**
   * Saddle mass as a percent of the horse's nominal mass.
   */
  share: number;
}
