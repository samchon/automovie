
import type {
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The phase-dependent constraints of the actual custody spans. */
export type AdmitOverheadSpan = (
  phase: "lift" | "lower" | "assistedSeat" | "carriedSeat",
  from: IAutoMovieRigidTransform,
  to: IAutoMovieRigidTransform,
) => boolean;
