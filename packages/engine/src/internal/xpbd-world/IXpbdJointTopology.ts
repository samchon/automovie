import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { solveXpbdJoints } from "../../physics/internal/solveXpbdJoints";

export interface IXpbdJointTopology {
  forest: AutoMovieEngineXpbdArticulation.IForest;
  positions: ReturnType<typeof solveXpbdJoints.preparePositions>;
  loopMotors: readonly ReturnType<typeof solveXpbdJoints.prepareLoopMotors>[];
}
