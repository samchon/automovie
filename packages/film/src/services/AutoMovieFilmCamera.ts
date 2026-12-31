import type {
  IAutoMovieFilmView,
  IAutoMovieResolvedCamera,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { IPlacement } from "../internal/camera/IPlacement";
import * as exposureModule from "../internal/camera/exposure";
import { placeCamera } from "../internal/camera/placeCamera";
import * as projectionModule from "../internal/camera/projection";

/** Camera services shared by direct callers and the installed film queries. */
export namespace AutoMovieFilmCamera {
  /**
   * Near-plane bounds in metres from the sensor window and its shifts.
   * A collapsed interval or unrepresentable bound has no projection.
   */
  export function projection(
    lens: IAutoMovieFilmView["lens"],
  ): IAutoMovieFilmView.IProjection | null {
    return projectionModule.projection(lens);
  }

  /**
   * Pupil diameter in the units of the focal length and linear gain.
   * Nonpositive settings or an unrepresentable result give no exposure.
   */
  export function exposure(
    input: Parameters<typeof exposureModule.exposure>[0],
  ): Pick<IAutoMovieFilmView, "pupilDiameter" | "exposure"> | null {
    return exposureModule.exposure(input);
  }

  /**
   * World camera from a placed frame or a prepared one- or two-region gate.
   * The gate and world points must describe the same projection. A degenerate
   * aim or an unsatisfied region fit gives no camera.
   */
  export function frame(
    input: IPlacement,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieResolvedCamera | null {
    return placeCamera(input, work);
  }
}
