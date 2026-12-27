import type { IAutoMovieModelDeclaration, IAutoMoviePartSurface } from "@automovie/interface";

import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/** One place of a member that something touches, laid in the frame of the whole model at rest. */
export interface IPartContact
  extends Omit<IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>, "frame"> {
  readonly at: PartPoint;

  /** Turn of its frame, `+Y` out of the thing. */
  readonly turn: PartTurn;
}
