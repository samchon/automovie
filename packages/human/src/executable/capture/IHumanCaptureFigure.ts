import type { IAutoMovieHumanPreparedSkin, IAutoMovieRigPose } from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import type * as THREE from "three";

import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";

/** One person on the stage of the captures. */
export interface IHumanCaptureFigure {
  readonly person: string;
  readonly prepared: IAutoMovieHumanPreparedSkin;
  readonly instance: IAutoMovieRenderModelInstance;

  /** The figure, turned to face +Z. */
  readonly root: THREE.Group;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  /** Centre of the bare figure's bounds at rest, metres. */
  readonly centre: THREE.Vector3;

  /** Diagonal of those bounds, metres. */
  readonly size: number;

  /** Pixels on each side of a picture. */
  readonly raster: number;

  /** Gives the pose in which one place of this person lies on another. */
  readonly touch: (touch: IHumanCaptureTouch) => readonly IAutoMovieRigPose.IValue[];

  /** Let the key lamp cast shadows within a sphere about the centre, metres. */
  readonly light?: (radius: number) => void;
  readonly dispose: () => void;
}
