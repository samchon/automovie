import type { IXpbdCandidateBody } from "./IXpbdCandidateBody";

/** A collider and the identity and response class of its body. */
export interface IXpbdContactCandidate {
  readonly body: IXpbdCandidateBody;
}
