import type { IAutoMovieGarmentAerodynamics } from "../../../soft/IAutoMovieGarmentAerodynamics";
import type { IAutoMovieIndexedSoftCloth } from "../../../soft/IAutoMovieIndexedSoftCloth";
import type { IAutoMovieMotionGarmentCut } from "./IAutoMovieMotionGarmentCut";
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
  /** The air around and inside the garment. Absent: no air acts on it. */
  readonly aerodynamics?: IAutoMovieGarmentAerodynamics;
  /** Cuts made in the garment while it is worn. Absent: none. */
  readonly cuts?: readonly IAutoMovieMotionGarmentCut[];
}
