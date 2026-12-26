import type { IAutoMovieHumanSharedSkeleton } from "@automovie/interface";

/**
 * One joint row in the human skeleton table: its parent, region, anatomical side,
 * mirror counterpart, side-independent role, toe index and skin segment frame.
 */
export interface IHumanJointRecord {
  readonly bone: string;
  readonly parent: string | null;
  readonly region: IAutoMovieHumanSharedSkeleton.ILine["region"];
  readonly side: "left" | "right" | null;
  /** Opposite-side bone name for paired joints, or `bone` itself for axial joints. */
  readonly mirror: string;
  /** Side-independent anatomical role (e.g. `"UpperArm"`, `"Hand"`, `"hips"`). */
  readonly part: string;
  /** Zero-based toe index (`0` = hallux through `4` = fifth toe), or `null`. */
  readonly toeIndex: number | null;
  /** Segment frame key used by skin skeleton derivation, or `null` when none applies. */
  readonly segment: string | null;
}
