import type {
  IAutoMovieClip,
  IAutoMovieModel,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IBuildingDoorPanel } from "./IBuildingDoorPanel";

/*
 * Measured aperture and linked stage models of an existing door instance.
 */
/**
 * One source door expressed as an aperture plus fixed and moving geometry.
 */
export interface IBuildingDoorDoor {
  /**
   * Fixed frame in the aperture's original sill-centered coordinates.
   */
  readonly fixed: IAutoMovieModel;

  /**
   * Articulated leaf drawn as one model under the stage node at the leaf
   * frame.
   */
  readonly leaf: IAutoMovieModel;

  /**
   * Leaf frame in the aperture's sill-centered coordinates, metres: origin at
   * the leaf's bottom hinge corner on the hinge face, +X toward the latch.
   */
  readonly leafFrame: IAutoMovieTransform;

  /**
   * Wall cut width and height measured from the fixed frame, metres.
   */
  readonly width: number;
  readonly height: number;

  /**
   * Clear passage width and crosswise center after the leaf swings, metres.
   */
  readonly clearWidth: number;

  /**
   * Clear aperture height below the frame's head, metres.
   */
  readonly clearHeight: number;
  readonly clearCenter: number;

  /**
   * The leaf's travel as one opening panel reads it in the leaf frame.
   */
  readonly panel: IBuildingDoorPanel;

  /**
   * Make the optional authored swing using the closed world orientation of
   * the leaf frame and shot seconds.
   */
  readonly clip: (rotation: IAutoMovieQuaternion) => IAutoMovieClip | null;
}
