import type { IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkInputs, IAutoMovieHumanTrunkSolver, IAutoMovieHumanTrunkState } from "@automovie/interface";
import { HUMAN_TRUNK_GUIDES_SHARE } from "../trunk-guides/HUMAN_TRUNK_GUIDES_SHARE";
import { HUMAN_TRUNK_LANDMARKS_CHEST } from "../trunk-landmarks/HUMAN_TRUNK_LANDMARKS_CHEST";
import { HUMAN_TRUNK_LANDMARKS_WAIST } from "../trunk-landmarks/HUMAN_TRUNK_LANDMARKS_WAIST";
import { HUMAN_TRUNK_SHAPES_CROTCH_WIDTH } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_CROTCH_WIDTH";
import { humanBreastProfileStart } from "../../chest/breast-profile/humanBreastProfileStart";
import { humanTrunkClosureGroin } from "../trunk-closure/humanTrunkClosureGroin";
import { humanTrunkClosurePaths } from "../trunk-closure/humanTrunkClosurePaths";
import { humanTrunkClosureTapes } from "../trunk-closure/humanTrunkClosureTapes";
import { humanTrunkLandmarksAt } from "../trunk-landmarks/humanTrunkLandmarksAt";
import { humanTrunkSolverContext } from "./humanTrunkSolverContext";


/**
 * Close the tapes and the paths and give the state that closes them.
 *
 * @param fixed The inputs, crotch height and neck chain.
 * @returns The solved state.
 */
export function humanTrunkSolverConverge(
  fixed: IAutoMovieHumanTrunkSolver.IFixed,
): IAutoMovieHumanTrunkState {
  const ctx: IAutoMovieHumanTrunkContext = humanTrunkSolverContext(fixed);
  const st: IAutoMovieHumanTrunkState = start(ctx);

  for (let pass: number = 0; pass < PASSES; pass++) {
    humanTrunkClosureTapes(ctx, st);
    humanTrunkClosurePaths(ctx, st);
  }
  st.groin = humanTrunkClosureGroin(ctx, st);

  return st;
}

/**
 * Passes closing the tapes and the paths together; the second only corrects
 * what the first moved.
 */
const PASSES: number = 2;

/**
 * The start of the solve: the population's landmark places and rings a tenth
 * wider than circles of the tapes.
 * Parameter ctx: The context.
 * Returns: The initial state.
 */
function start(ctx: IAutoMovieHumanTrunkContext): IAutoMovieHumanTrunkState {
  const inputs: IAutoMovieHumanTrunkInputs = ctx.fixed.inputs;
  function at(share: number): number {
    return humanTrunkLandmarksAt(
      ctx.fixed.crotch,
      ctx.cervicale[1],
      share,
    );
  }
  function round(tape: number): number {
    return (tape / (2 * Math.PI)) * 1.1;
  }

  return {
    waist: at(HUMAN_TRUNK_LANDMARKS_WAIST),
    bust: at(HUMAN_TRUNK_LANDMARKS_CHEST),
    shoulderZ: inputs.biacromial / 2,
    anterior: HUMAN_TRUNK_GUIDES_SHARE.anteriorAxillary,
    groin: HUMAN_TRUNK_SHAPES_CROTCH_WIDTH * round(inputs.hip),
    projection: humanBreastProfileStart(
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
