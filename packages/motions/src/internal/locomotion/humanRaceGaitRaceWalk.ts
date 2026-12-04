import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { walkWalking } from "../../compose/locomotion/walkWalking";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import { HUMAN_RACE_GAIT_FROUDE } from "./HUMAN_RACE_GAIT_FROUDE";
import { HUMAN_RACE_GAIT_SWING } from "./HUMAN_RACE_GAIT_SWING";
import { HUMAN_RACE_GAIT_BOB } from "./HUMAN_RACE_GAIT_BOB";
import { HUMAN_RACE_GAIT_ARMS } from "./HUMAN_RACE_GAIT_ARMS";

/**
 * Walks quickly toward a world floor point with one foot always down.
 *
 * Its short double support and bent-elbow swing are specified in its
 * gait. Its speed scales with hip height and is about 2.9 m/s at a 0.93 m
 * hip. Skill and seed vary ordinary step timing while preserving the
 * route and contacts. For competition choreography, specify the advancing
 * leg's straight-knee requirement separately.
 */
export const humanRaceGaitRaceWalk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.IParams> =
  prepareHumanGaitStyled(
    "raceWalk",
    (): IAutoMovieMotionHumanWalkGait => ({
      ...walkWalking(HUMAN_RACE_GAIT_FROUDE),
      swing: HUMAN_RACE_GAIT_SWING,
      bob: { ...HUMAN_RACE_GAIT_BOB },
      arms: { ...HUMAN_RACE_GAIT_ARMS },
    }),
  );
