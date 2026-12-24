import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";

/** The models of one named still capture. */
export interface IArchetypeCaptureSubject {
  /** The models drawn, in their order along the diagonal. */
  members: readonly IArchetypeCaptureMember[];

  /** What the compiler finds wrong with what is drawn; empty for a sound subject. */
  faults: readonly string[];
}
