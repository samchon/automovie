import type { IAutoMovieMesh } from "../../model/IAutoMovieMesh";

/** One rigid eye globe mesh bound to its eye bone in a prepared realistic Human. */
export interface IAutoMovieHumanPreparedSkinEye {
  /** Eye bone this globe rides (`leftEye` or `rightEye`). */
  bone: "leftEye" | "rightEye";

  /** Piece name, such as `eye.globe` or `eye.globe.mirror`. */
  name: string;

  /** Eye globe triangle mesh in body rest metres. */
  mesh: IAutoMovieMesh;
}
