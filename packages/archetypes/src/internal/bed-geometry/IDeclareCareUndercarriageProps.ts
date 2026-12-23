import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";

/** What the undercarriage of a care bed is laid out from. */
export interface IDeclareCareUndercarriageProps {
  /** Its casters, chassis and columns. */
  build: AutoMovieArchetypeBed.ICareBuild;

  /** From the bed's middle to the middle of a caster's tread, metres. */
  track: IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeBed.Dimension>;

  /** From the litter's height down to the underside its columns hold, metres. */
  under: number;

  /** The parts of the litter, which rise with it. */
  carries: readonly string[];
}
