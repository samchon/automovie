import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import type { SkinModel } from "./SkinModel";

/** Which skins are solved. */
export interface ISkinInput {
  /** The staging, and from what it goes on. */
  readonly staging: ICompilationInput;

  /** Id of the body in it. */
  readonly body: string;

  /** The declared model that draws the body. */
  readonly model: SkinModel;

  /** The seconds that are solved, on the clock of the staging. */
  readonly interval: IAutoMovieMotionInterval;
}
