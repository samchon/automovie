import type { IAutoMovieIndexedSoftCloth } from "../../../soft/IAutoMovieIndexedSoftCloth";
import type { IAutoMovieSoftAerodynamics } from "../../../soft/IAutoMovieSoftAerodynamics";
import type { IAutoMovieMotionGarmentLayer } from "./IAutoMovieMotionGarmentLayer";
import type { IAutoMovieMotionMovementClothFollow } from "./IAutoMovieMotionMovementClothFollow";

/**
 * Prepare the rest mesh, masses and attachments for a worn layer. Garments of
 * one dressing on one wearer touch each other in the dressing's order, and an
 * inner one does not feel the outer one.
 */
export interface IAutoMovieMotionGarmentFit extends IAutoMovieMotionGarmentLayer {
  /** Bind material at or above the layer origin minus this depth in wearer metres. */
  readonly band: IAutoMovieMotionMovementClothFollow.IBand;
  /** Use the layer's fabric for compliance. Refuse a law without evidence. */
  readonly solver: Omit<IAutoMovieIndexedSoftCloth.ISolver, "stretchCompliance" | "dihedralCompliance">;
  readonly colliders: IAutoMovieIndexedSoftCloth["colliders"];
  readonly selfCollision: boolean;
  /** The air around the garment, in world metres per second. Absent: no air acts on it. */
  readonly aerodynamics?: IAutoMovieSoftAerodynamics;
}
