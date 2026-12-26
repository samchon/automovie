import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";

/** Boundary observations needed only while joining adjacent measurements. */
export type IMeasured = AutoMovieKinematicsClearanceMeasuring.IMeasured & {
  readonly clearance: { readonly startsBelow?: boolean | undefined; readonly endsBelow?: boolean | undefined };
};
