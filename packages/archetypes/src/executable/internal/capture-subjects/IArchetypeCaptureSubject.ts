import type { IArchetypeCaptureInstant } from "./IArchetypeCaptureInstant";
import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";

/** The members, duration and instants of one named capture. */
export interface IArchetypeCaptureSubject {
  /**
   * The archetypes drawn.
   */
  members: readonly IArchetypeCaptureMember[];

  /**
   * Running time in seconds of a moving subject; absent for a still one.
   */
  duration?: number;

  /**
   * Named instants of a moving subject.
   */
  instants?: readonly IArchetypeCaptureInstant[];
}
