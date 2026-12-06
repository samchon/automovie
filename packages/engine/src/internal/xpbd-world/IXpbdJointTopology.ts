import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { prepareXpbdJointPositions } from "../xpbd-joint/prepareXpbdJointPositions";
import type { prepareXpbdLoopMotors } from "../xpbd-joint/prepareXpbdLoopMotors";

export interface IXpbdJointTopology {
  forest: AutoMovieEngineXpbdArticulation.IForest;
  positions: ReturnType<typeof prepareXpbdJointPositions>;
  loopMotors: readonly ReturnType<typeof prepareXpbdLoopMotors>[];
}
