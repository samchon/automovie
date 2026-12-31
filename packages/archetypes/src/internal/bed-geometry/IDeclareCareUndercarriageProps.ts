import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IBedInputs } from "./IBedInputs";

/** What the undercarriage of a care bed is laid out from. */
export interface IDeclareCareUndercarriageProps {
  /** Its casters, chassis and columns. */
  build: IBedInputs.ICareBuild;

  /** The colors of its frame and its tyres. */
  colors: Readonly<Record<IBedInputs.CareColored, string>>;

  /** From the bed's middle to the middle of a caster's tread, metres. */
  track: IAutoMovieModelDeclaration.IBind<number, IBedInputs.Dimension>;

  /** From the litter's height down to the underside its columns hold, metres. */
  under: IAutoMovieModelDeclaration.IExpression<never>;

  /** The parts of the litter, which rise with it. */
  carries: readonly string[];
}
