import type { IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkInputs, IAutoMovieHumanTrunkSolver, IAutoMovieHumanTrunkState } from "@automovie/interface";
import { AutoMovieHumanBreastProfile } from "../../../generation/AutoMovieHumanBreastProfile";
import { AutoMovieHumanTrunkClosure } from "../../../generation/AutoMovieHumanTrunkClosure";
import { AutoMovieHumanTrunkGuides } from "../../../generation/AutoMovieHumanTrunkGuides";
import { AutoMovieHumanTrunkLandmarks } from "../../../generation/AutoMovieHumanTrunkLandmarks";
import { AutoMovieHumanTrunkShapes } from "../../../generation/AutoMovieHumanTrunkShapes";

import { context } from "./context";

export function converge(
  fixed: IAutoMovieHumanTrunkSolver.IFixed,
): IAutoMovieHumanTrunkState {
  const ctx: IAutoMovieHumanTrunkContext = context(fixed);
  const st: IAutoMovieHumanTrunkState = start(ctx);

  for (let pass: number = 0; pass < PASSES; pass++) {
    AutoMovieHumanTrunkClosure.tapes(ctx, st);
    AutoMovieHumanTrunkClosure.paths(ctx, st);
  }
  st.groin = AutoMovieHumanTrunkClosure.groin(ctx, st);

  return st;
}

/*
 * Passes closing the tapes and the paths together; the second only corrects
 * what the first moved.
 */
const PASSES: number = 2;

/*
 * The start of the solve: the population's landmark places and rings a tenth
 * wider than circles of the tapes.
 * Parameter ctx: The context.
 * Returns: The initial state.
 */
function start(ctx: IAutoMovieHumanTrunkContext): IAutoMovieHumanTrunkState {
  const inputs: IAutoMovieHumanTrunkInputs = ctx.fixed.inputs;
  function at(share: number): number {
    return AutoMovieHumanTrunkLandmarks.at(
      ctx.fixed.crotch,
      ctx.cervicale[1],
      share,
    );
  }
  function round(tape: number): number {
    return (tape / (2 * Math.PI)) * 1.1;
  }

  return {
    waist: at(AutoMovieHumanTrunkLandmarks.WAIST),
    bust: at(AutoMovieHumanTrunkLandmarks.CHEST),
    shoulderZ: inputs.biacromial / 2,
    anterior: AutoMovieHumanTrunkGuides.SHARE.anteriorAxillary,
    groin: AutoMovieHumanTrunkShapes.CROTCH_WIDTH * round(inputs.hip),
    projection: AutoMovieHumanBreastProfile.start(
      inputs.chest,
      inputs.underbust,
    ),
    widths: {
      buttock: round(inputs.hip),
      highHip: round(inputs.highHip),
      waist: round(inputs.waist),
      fold: round(inputs.underbust),
      bust: round(inputs.chest),
    },
  };
}
