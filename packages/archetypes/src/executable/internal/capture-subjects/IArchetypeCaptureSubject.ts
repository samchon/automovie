import type { IArchetypeCaptureFault } from "./IArchetypeCaptureFault";
import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";

/** The models of one named still capture. */
export interface IArchetypeCaptureSubject {
  /** The models drawn, in their order along the diagonal. */
  members: readonly IArchetypeCaptureMember[];

  /**
   * What the compiler finds on what is drawn, or on a pose or a break that could not be, in
   * the order found; empty for a sound subject.
   */
  faults: readonly IArchetypeCaptureFault[];
}
