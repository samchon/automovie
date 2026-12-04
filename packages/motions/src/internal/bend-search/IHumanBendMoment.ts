import type { IHumanBendPlaced as IPlaced } from "./IHumanBendPlaced";
import type { IHumanBendGoal as IGoal } from "./IHumanBendGoal";

/** The placed posture and wrist goal at one bend sample. */
export type IHumanBendMoment = IPlaced & IGoal;
