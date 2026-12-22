import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";

export interface IGripWindow {
  readonly side: AutoMovieHumanSide;
  readonly site: string;
  /** The hand's grip socket in the prop's frame. */
  readonly local: Frame;
  /** How the hand may still move on the handle when it takes hold, in the hand bone's frame. */
  readonly free?: readonly IBodyFreedom.IMotion[];
  readonly start: number;
  end: number;
  readonly supporting?: true;
  /** The performance begins with this hold. */
  readonly entered?: true;
}
