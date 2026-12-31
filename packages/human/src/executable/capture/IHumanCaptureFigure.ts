import type { IAutoMovieHumanPreparedSkin, IAutoMovieRigPose } from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import type * as THREE from "three";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureStand } from "./IHumanCaptureStand";
import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";
import type { IHumanCaptureStudio } from "./portrait/IHumanCaptureStudio";

/** One person on the stage of the captures. */
export interface IHumanCaptureFigure {
  readonly person: string;
  readonly prepared: IAutoMovieHumanPreparedSkin;
  readonly instance: IAutoMovieRenderModelInstance;

  /** The figure, turned to face +Z. */
  readonly root: THREE.Group;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  /** Report the operation starting on the capture page, including work before the first seek. */
  readonly phase?: (stage: string) => void;

  /** Fixed comparison frame when several people must share the same camera and lights. */
  readonly studio?: IHumanCaptureStudio;

  /** Validate a new placement before the action becomes reusable across views. */
  readonly checkPlacement?: (action: IHumanCaptureAction, faults: ReturnType<IAutoMovieRenderModelInstance["applyPose"]>) => void;

  /** A reference view shows only the light probe. Its wearer must remain hidden. */
  readonly showReference?: (reference: THREE.Mesh | undefined) => void;

  /** Update the finish after a successful pose and fit, once across all its views. */
  readonly follow?: () => void;

  /** Centre of the stage or the bare figure's bounds at rest, metres. */
  readonly centre: THREE.Vector3;

  /** Diameter of the stage or the diagonal of those bounds, metres. */
  readonly size: number;

  /** Pixels on each side of a picture. */
  readonly raster: number;

  /** Gives the pose in which one place of this person lies on another. */
  readonly touch: (touch: IHumanCaptureTouch) => readonly IAutoMovieRigPose.IValue[];

  /** How the person stands relaxed. */
  readonly relaxed: IHumanCaptureStand;

  /** Let the lamps cast shadows within a sphere about the centre, metres. */
  readonly light?: (radius: number) => void;
  readonly dispose: () => void;
}
