import type { IAutoMovieVector3 } from "@automovie/interface";

export namespace lieDownShift {
  /*
   * The root's floor shift that keeps a standing entry's feet in place: the stood
   * pelvis less a pelvis, the one at the posture through the first phase and the
   * landed one after it.
   *
   * Part of `lieDown.plan`, which prepares it once per plan.
   * Parameter prepared: What the plan prepared for it.
   * Returns: The shift's reader, at a pelvis's place.
   */
  export function prepareLieDownShift(
    prepared: ILieDownShiftPrepared,
  ): (pelvis: IAutoMovieVector3) => IAutoMovieVector3 {
    const { x, z }: IAutoMovieVector3 = prepared.stood;
    return (pelvis: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: x - pelvis.x,
      y: 0,
      z: z - pelvis.z,
    });
  }

  /*
   * What `lieDown.plan` prepared for its shift.
   */
  export interface ILieDownShiftPrepared {
    /*
     * The pelvis where the body stood.
     */
    stood: IAutoMovieVector3;
  }
}
