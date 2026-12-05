import type { IDisc as IHumanArmConnectDisc } from "./IDisc";
import type { IReading as IHumanArmConnectReading } from "./IReading";

/**
 * A query.
 */
export interface IQuery<State = unknown> {
  /**
   * The configuration the path leaves, its time coordinate last.
   */
  start: readonly number[];

  /**
   * The configuration it reaches, its time coordinate last.
   */
  goal: readonly number[];

  /**
   * Each joint coordinate's least value (`RealVectorBounds::low`).
   */
  low: readonly number[];

  /**
   * Each joint coordinate's greatest value (`RealVectorBounds::high`).
   */
  high: readonly number[];

  /**
   * The coordinate pairs whose domain is a disc about the origin, sampled
   * within the disc rather than its bounding box.
   */
  discs: readonly IHumanArmConnectDisc[];

  /**
   * Whether a configuration is valid at the time it carries.
   */
  valid: (q: readonly number[]) => boolean;

  /**
   * The same validity read with the margin it leaves, for conservative
   * advancement along a motion (`prepareHumanArmMotionDisplacement`). Absent, every state of
   * a motion is read.
   */
  reading?: IHumanArmConnectReading<State>;

  /**
   * The seconds one unit of the time coordinate spans.
   */
  scale: number;

  /**
   * Each joint coordinate's velocity limit, coordinate units per second
   * (`GetVelocityLimits`).
   */
  velocities: readonly number[];
}
