import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import { HUMAN_HORROR_GAIT_SCATTER } from "./HUMAN_HORROR_GAIT_SCATTER";
import { prepareHumanHorrorGaitGait } from "./prepareHumanHorrorGaitGait";
import { HUMAN_HORROR_GAIT_SHAMBLE } from "./HUMAN_HORROR_GAIT_SHAMBLE";

/**
 * A shamble: a dragged stiff leg stood on briefly, the trunk leaning and the
 * arms hanging.
 */
export const humanHorrorGaitShamble: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.ILimp> =
  prepareHumanGaitStyled(
    "shamble",
    (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.ILimp>,
    ): IAutoMovieMotionHumanWalkGait => {
      const side: AutoMovieHumanSide = context.params.side ?? "right";

      // Each member drags at a pace of its own, so a crowd falls out of step.
      const pace: number =
        1 + HUMAN_HORROR_GAIT_SCATTER * (2 * context.random("shamble").float(0) - 1);
      return {
        ...prepareHumanHorrorGaitGait({ ...HUMAN_HORROR_GAIT_SHAMBLE, froude: HUMAN_HORROR_GAIT_SHAMBLE.froude * pace * pace }),
        stiff: side,
        limp: { side, share: 0.2 },
        unevenness: 2,
      };
    },
  );
