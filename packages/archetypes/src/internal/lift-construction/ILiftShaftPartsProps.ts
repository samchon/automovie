import type { IAutoMovieBuildWall } from "@automovie/interface";

/*
 * Shaft inputs and its shared rigid box producer.
 */
/**
 * The local bounds and cut data of a shaft, all in metres. The four walls
 * share a rectangular plan and one wall thickness. Each door cut uses the
 * wall kernel's face-opening coordinates.
 */
export interface ILiftShaftPartsProps extends Omit<
  IAutoMovieBuildWall.IProps,
  "depth"
> {
  /**
   * Thickness of each sheet, along its local normal.
   */
  thickness: number;

  /**
   * Common centre elevation in shaft-local metres.
   */
  centerY: number;

  /**
   * Forward outer face of the shaft, local +Z.
   */
  front: number;

  /**
   * Rear outer face of the shaft, local −Z.
   */
  back: number;

  /**
   * Model-local material id shared by the shaft parts.
   */
  material: string | null;
}
