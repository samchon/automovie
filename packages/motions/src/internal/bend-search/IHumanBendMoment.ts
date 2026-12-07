import type { IHumanBendGoal as IGoal } from "./IHumanBendGoal";
import type { IHumanBendPlaced as IPlaced } from "./IHumanBendPlaced";

/** The placed posture and wrist goal at one bend sample. */
export type IHumanBendMoment = IPlaced & IGoal;
