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
  /** The joint that the garment goes with, and how deep below the layer origin it holds the cloth. */
  readonly band: IAutoMovieMotionMovementClothFollow.IBand;
  /** Use the layer's fabric for compliance. Refuse a law without evidence. */
  readonly solver: Omit<IAutoMovieIndexedSoftCloth.ISolver, "stretchCompliance" | "dihedralCompliance">;
  readonly colliders: IAutoMovieIndexedSoftCloth["colliders"];
  readonly selfCollision: boolean;
  /** The air around and inside the garment. Absent: no air acts on it. */
  readonly aerodynamics?: IAutoMovieGarmentAerodynamics;
  /** Cuts made in the garment while it is worn. Absent: none. */
  readonly cuts?: readonly IAutoMovieMotionGarmentCut[];
  /**
   * A coarser mesh to solve in the garment's place, for a wearer that the camera
   * keeps far away. The garment is still shown with its own mesh. It is solved in
   * full while it is cut or a closure is worked. Absent: always in full.
   */
  readonly control?: IAutoMovieMotionGarmentFit.IControl;
}
export namespace IAutoMovieMotionGarmentFit {
  export interface IControl {
    /**
     * Largest metres between neighbouring vertices along the sewn outlines, more
     * than the garment's own spacing.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing: number;
  }
}
