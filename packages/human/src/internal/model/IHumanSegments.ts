import type { IHumanSegment } from "./IHumanSegment";

/** What a person weighs, part by part. The rig of the person takes it into its links. */
export interface IHumanSegments {
  /** The parts, parents first. */
  readonly segments: readonly IHumanSegment[];

  /** The sum of the parts, kilograms. */
  readonly mass: number;
}
