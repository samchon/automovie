import type {
  IAutoMovieCurlChainUntilContact,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/**
 * A capsule of a named phalanx: its bone's index, its shape and the overlap it
 * rests with.
 */
export interface ICapsule {
  index: number;
  shape: Extract<IAutoMoviePhysicalShape, { kind: "capsule" }>;
  rest: Pick<IAutoMovieCurlChainUntilContact.ICollider, "restOverlap">;
}
