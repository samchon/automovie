import type { IAutoMoviePerformanceReader } from "@automovie/interface";
import type * as THREE from "three";

/** A drawing of the film's person that follows the performance. */
export interface IHumanFilmFigure {
  readonly object: THREE.Object3D;

  /** Show the person as sampled, with the face and the voice. */
  place(performer: IAutoMoviePerformanceReader.ISubject): void;
  dispose(): void;
}
