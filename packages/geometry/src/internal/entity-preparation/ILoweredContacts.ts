import type {
  IAutoMovieArticulatedRig,
  IAutoMovieMotionSlot,
  IAutoMovieSite,
} from "@automovie/interface";

/** The links of joints and the sites and slots on them. */
export interface ILoweredContacts {
  /** One link for each joint, each after the link that carries it. */
  readonly bones: IAutoMovieArticulatedRig.IBone[];

  /** Every affordance on the link that moves it. */
  readonly sites: IAutoMovieSite[];

  /** The sites another may occupy. */
  readonly slots: IAutoMovieMotionSlot.ISlot[];
}
