import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

/** The gait and the grip share one tip trajectory and one rigid hand attachment. */
export interface ICuffCourse {
  readonly prop: string;
  readonly handle: Frame;
  readonly knots: readonly number[];
  readonly start: number;
  readonly shoulder: Vector;
  readonly upper: number;
  readonly elbow: Vector;
  readonly forward: Vector;
  readonly transfers: readonly { start: number; end: number; at(second: number): Frame }[];
  at(second: number): Frame;
  pole(second: number): Vector;
}
