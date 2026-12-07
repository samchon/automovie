import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";

/** A posed barrel: its part's frame with the barrel its producer published. */
export interface IQuadrupedBarrelBar {
  /** The rear end's centre, model metres. */
  from: IAutoMovieVector3;

  /** The front end's centre, model metres. */
  to: IAutoMovieVector3;

  /** The axis's length between the ends' centres, metres. */
  length: number;

  /** The section. */
  section: IQuadrupedBarrelSection;

  /** The part's frame, unit scale. */
  frame: IAutoMovieTransform;
}
