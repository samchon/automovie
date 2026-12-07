import type {
  IAutoMoviePhysicalContactBinding,
  IAutoMoviePhysicalPointBound,
} from "@automovie/interface";

export type PhysicalContactBindingAdmissionAdmit = (
  bindings: IAutoMoviePhysicalContactBinding[] | undefined,
  pointBounds?: IAutoMoviePhysicalPointBound[],
) => void;
