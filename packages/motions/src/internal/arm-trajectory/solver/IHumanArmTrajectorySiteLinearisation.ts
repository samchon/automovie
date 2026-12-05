import type { IHumanArmTrajectorySiteErrorReading } from "./IHumanArmTrajectorySiteErrorReading";

/**
 * The site components and their linearized coordinates.
 */
export type IHumanArmTrajectorySiteLinearisation = Pick<IHumanArmTrajectorySiteErrorReading, "offsets" | "index" | "offsetRows">;
