import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";

/** The models of one named still capture. */
export interface IArchetypeCaptureSubject {
  /** The models drawn, in their order along the diagonal. */
  members: readonly IArchetypeCaptureMember[];
}
