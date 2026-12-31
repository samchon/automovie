import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { IHumanJointTurn } from "../humanoid-rom/IHumanJointTurn";
import type { IFigureTurn } from "./IFigureTurn";

/** A rig's axes and couplings share turns only while stating that rig. */
export type PreparedFigureTurns = Map<IHumanJointTurn, readonly [IHumanJointLimits, IFigureTurn]>;
