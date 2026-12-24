import type {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

/** Units of solids with their movement, as a proof of distances reads them. */
export interface IPlacedUnits {
  readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

  /** Number of each unit among the links of the proof. */
  readonly slots: readonly number[];

  /** Why a unit has no known way over the time, or `null`. */
  readonly missing: readonly (string | null)[];
  readonly place: AutoMoviePhysicsClearanceProof.IProps["place"];
  readonly vary: AutoMoviePhysicsClearanceProof.IProps["vary"];
  readonly bend: NonNullable<AutoMoviePhysicsClearanceProof.IProps["bend"]>;

  /** Seconds inside the interval at which a value or a rate jumps, rising. */
  readonly jumps: readonly number[];
}
