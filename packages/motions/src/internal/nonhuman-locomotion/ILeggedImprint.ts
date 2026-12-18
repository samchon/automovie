import type { AutoMovieCoreGroundImprint } from "@automovie/core";
import type { IAutoMovieMotionLeggedMoved } from "@automovie/interface";

import type { AutoMovieMotionLegged } from "../../primitives/legged/quadruped/AutoMovieMotionLegged";

/** The footprint request once the source movement has been placed. */
export interface ILeggedImprint<
  Gait extends string,
  Effector extends string,
  Link extends string,
> extends Pick<AutoMovieCoreGroundImprint.IProps, "ground" | "material"> {
  contacts: AutoMovieMotionLegged.IImprint["contacts"];
  movement: IAutoMovieMotionLeggedMoved<Gait, Effector, Link>;
}
