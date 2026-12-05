import type { IHumanProbeWall } from "./IHumanProbeWall";

/** A prepared wall in its stored frame or reflected in the median plane. */
export interface IHumanProbeWallSide {
  /** The prepared wall in the stored family's frame. */
  readonly wall: IHumanProbeWall;

  /** Whether to reflect the path and wall across the median plane. */
  readonly reflected: boolean;
}
