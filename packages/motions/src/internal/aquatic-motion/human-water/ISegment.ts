import { AutoMovieEngineMotionHydrodynamics } from "@automovie/engine";
import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A segment placed from one canonical bone slot. */
export interface ISegment {
  volume: number;
  centreAt: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3;
  resolve: ReturnType<typeof AutoMovieEngineMotionHydrodynamics.prepareResolve>;
}
