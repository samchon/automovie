import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

export interface IGripWindow {
  readonly side: AutoMovieHumanSide;
  readonly site: string;
  readonly local: Frame;
  readonly start: number;
  end: number;
  readonly supporting?: true;
}
