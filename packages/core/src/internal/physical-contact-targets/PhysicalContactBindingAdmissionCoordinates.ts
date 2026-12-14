import type {
  IAutoMoviePhysicalContactBinding,
  IAutoMoviePhysicalPointBound,
} from "@automovie/interface";

export type PhysicalContactBindingAdmissionCoordinates = (
  bindings: IAutoMoviePhysicalContactBinding[],
  pointBounds: IAutoMoviePhysicalPointBound[],
) => number;
