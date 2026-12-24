import type { IAutoMoviePerformanceReader } from "@automovie/interface";
import type * as THREE from "three";

/** A drawing of the film's person that follows the performance. */
export interface IHumanFilmFigure {
  readonly object: THREE.Object3D;

  /** Wait until the figure can be placed at a film second. */
  ready(second: number): Promise<void>;

  /** Show the person as sampled at a film second, with the face and the voice. */
  place(performer: IAutoMoviePerformanceReader.ISubject, second: number): void;
  dispose(): void;
}
