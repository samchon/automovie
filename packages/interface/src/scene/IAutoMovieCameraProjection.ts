/** How a camera lays the scene on its picture. */
export type IAutoMovieCameraProjection =
  | IAutoMovieCameraProjection.IPerspective
  | IAutoMovieCameraProjection.IOrthographic
  | IAutoMovieCameraProjection.IPanorama;
export namespace IAutoMovieCameraProjection {
  /** Lines meet in the eye. The camera's `fovY` is its angle. */
  export interface IPerspective extends IShift {
    /** Discriminator. */
    type: "perspective";
  }

  /** Lines run side by side, as in a plan. The camera's `fovY` is not read. */
  export interface IOrthographic extends IShift {
    /** Discriminator. */
    type: "orthographic";

    /**
     * Height of the picture in metres.
     *
     * @exclusiveMinimum 0
     */
    height: number;
  }

  /**
   * The whole sphere around the eye: its width is one turn, with the camera's own
   * -Z in the middle, and its height goes from straight up to straight down. The
   * camera's `fovY` is not read.
   */
  export interface IPanorama {
    /** Discriminator. */
    type: "panorama";
  }

  /**
   * A frame moved over the plane of the picture while the camera still faces the
   * same way, as a shift lens keeps the walls of a high building upright. Both
   * are shares of the picture's height, 0 when absent.
   */
  export interface IShift {
    /** Toward the camera's right. */
    shiftX?: number;

    /** Toward the camera's up. */
    shiftY?: number;
  }
}
