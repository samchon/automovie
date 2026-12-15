import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { prepareXpbdJointPositions } from "../xpbd-joint/prepareXpbdJointPositions";
import type { prepareXpbdLoopMotors } from "../xpbd-joint/prepareXpbdLoopMotors";

export interface IXpbdJointTopology {
  forest: AutoMovieCoreXpbdArticulation.IForest;
  positions: ReturnType<typeof prepareXpbdJointPositions>;
  loopMotors: readonly ReturnType<typeof prepareXpbdLoopMotors>[];
}
