import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkPoleCarriageDrop } from "./IWalkPoleCarriageDrop";
import { type IWalkPoleFramePole } from "../pole-vault/IWalkPoleFramePole";

/**
 * A carried prop, its hands and its line in the heading's frame from the
 * root.
 */
export interface IWalkPoleCarriageHold {
  /**
   * The prop and its holding hands.
   */
  pole: IWalkPoleFramePole;

  /**
   * Each arm's shoulder joint, metres.
   */
  shoulders: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * The fulcrum: the lower hand's grip, or the only hand's, metres.
   */
  fulcrum: IAutoMovieVector3;

  /**
   * The way across the body the carried line leans, degrees from ahead toward
   * the trunk's middle.
   */
  across: number;

  /**
   * The lowering to the next action's plant; none when the walk is not cut
   * into one.
   */
  drop?: IWalkPoleCarriageDrop;
}
