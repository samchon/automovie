import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieJointPose,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import type * as THREE from "three";

import type { IHumanCaptureTouch } from "../IHumanCaptureTouch";

/** A prepared subject and the mouth used to construct its skin. */
export interface IHumanVisemeScene {
  /** Anatomical ear midpoint in the neutral skin chart, millimetres. */
  readonly bitragionMm?: AutoMovieVector3Tuple;
  person: string;
  prepared: IAutoMovieHumanPreparedSkin;
  mouth: IAutoMovieHumanOralAnatomy;
  instance: IAutoMovieRenderModelInstance;
  root: THREE.Group;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  raster: number;

  /** Gives the pose in which one place of this person lies on another. */
  touch: (touch: IHumanCaptureTouch) => IAutoMovieJointPose[];
  dispose: () => void;
}
