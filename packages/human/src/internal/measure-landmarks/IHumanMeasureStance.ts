import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Joints of the person whose measures are taken. */
export interface IHumanMeasureStance {
  /** By name, in millimetres: left, up and forward. */
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  /** Side of the limb that is measured. The left one where none is told. */
  readonly side?: "left" | "right";
  /** Height of the floor from which the heights of a person count, in millimetres. 0 where none is told. */
  readonly floor?: number;
}
