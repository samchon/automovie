import type { IAutoMoviePartAxis } from "@automovie/interface";

import type { IPartTravel } from "../IPartTravel";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/** What lets a member move against the one that carries it, laid in the model's rest frame. */
export interface IPartJoint extends Pick<IAutoMoviePartAxis, "type" | "range" | "home" | "drive"> {
  /** A place on the axis. */
  readonly at: PartPoint;

  /** Turns `+Y` into the axis: a hinge turns about it, and a slide goes along it. */
  readonly turn: PartTurn;

  /** The choice that decides whether it moves. Absent, it always does. */
  readonly travel?: IPartTravel;
}
