import type {
  AutoMovieKinematicsStagingPlaying,
  AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

type Played = AutoMovieKinematicsStagingPlaying.IPlayed;
type Leg = NonNullable<Played["legs"]>[number];
type Basis = Played["reportBasis"];
type Plan = Omit<AutoMovieKinematicsStepPlaying.ITimed, "passes" | "replay" | "names">;
type Playback<T> = Omit<Played, "legs" | "reportBasis"> & {
  readonly legs?: readonly (Omit<Leg, "timed"> & { readonly timed: T })[];
  readonly reportBasis:
    | Extract<Basis, { type: "standing" }>
    | (Omit<Extract<Basis, { type: "played" }>, "timed"> & { readonly timed: T });
};

/**
 * Separate the plans read by the next edition and the report from the
 * request that computed them. Keep the accepted leg histories intact.
 */
export function mapPlayback<From extends Plan, To extends Plan>(
  played: Playback<From>,
  convert: (timed: From) => To,
): Playback<To> {
  const { legs, reportBasis, ...rest } = played;
  const final = reportBasis.type === "played" ? convert(reportBasis.timed) : undefined;
  return {
    ...rest,
    reportBasis: reportBasis.type === "standing"
      ? reportBasis
      : { ...reportBasis, timed: final! },
    ...(legs && { legs: legs.map((leg) => ({
      ...leg,
      timed: reportBasis.type === "played" && leg.timed === reportBasis.timed
        ? final! : convert(leg.timed),
    })) }),
  };
}
