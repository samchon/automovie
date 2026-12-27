import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPoseSolids } from "./IPoseSolids";

/** Gives a known answer of a part for the pose from which its departure is counted, or `null` where it has to be asked. */
export type RepeatsAnswer = (
  part: IAutoMovieResolvedPart,
  near: IAutoMovieResolvedPose,
  solids: IPoseSolids | null,
  kept: readonly AutoMovieKinematicsPoseSolve.IKept[],
) => AutoMovieKinematicsPoseSolve.ISolved | null;
