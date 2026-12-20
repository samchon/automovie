import type { IAutoMovieIndexedSoftCloth } from "../../../soft/IAutoMovieIndexedSoftCloth";
import type { IAutoMovieMotionGarmentLayer } from "./IAutoMovieMotionGarmentLayer";
import type { IAutoMovieMotionMovementClothFollow } from "./IAutoMovieMotionMovementClothFollow";

/** Prepare the rest mesh, masses and attachments for a worn layer. */
export interface IAutoMovieMotionGarmentFit extends IAutoMovieMotionGarmentLayer {
  /** Bind material at or above the layer origin minus this depth in wearer metres. */
  readonly band: IAutoMovieMotionMovementClothFollow.IBand;
  /** Use the layer's fabric for compliance. Refuse a law without evidence. */
  readonly solver: Omit<IAutoMovieIndexedSoftCloth.ISolver, "stretchCompliance" | "dihedralCompliance">;
  readonly colliders: IAutoMovieIndexedSoftCloth["colliders"];
  readonly selfCollision: boolean;
}
