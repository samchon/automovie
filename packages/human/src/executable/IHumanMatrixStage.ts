import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import type * as THREE from "three";

/** Lit scene of one figure with its camera and world bounds. */
export interface IHumanMatrixStage {
  /** Figure turned to face the camera. */
  readonly root: THREE.Group;

  /** Background, lights and the figure. */
  readonly scene: THREE.Scene;

  /** Square inspection lens, not yet placed. */
  readonly camera: THREE.PerspectiveCamera;

  /** Centre of the figure's world bounds, metres. */
  readonly centre: THREE.Vector3;

  /** Diagonal of the figure's world bounds, metres. */
  readonly size: number;

  /**
   * Fit the shadow of the key lamp to a sphere about the centre.
   *
   * @param radius Radius in which a pose may cast its shadow, metres. At first half of `size`.
   */
  light(radius: number): void;

  /** Camera response, shade of the hollows and shadow policy the stage's lamps are drawn under. */
  readonly response: Required<Pick<IAutoMovieRenderDrawScene, "optics" | "beforeDraw" | "shading">>;
}
