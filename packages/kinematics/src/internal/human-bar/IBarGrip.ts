import type { AutoMovieHumanSide as Side, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

export interface IBarGrip {
  readonly side: Side;
  readonly site: string;
  readonly subject: string;
  readonly point: string;
  readonly fixed: Frame;
  readonly target: Frame;
  readonly wrist: Frame;
  readonly socket: Frame;
}
