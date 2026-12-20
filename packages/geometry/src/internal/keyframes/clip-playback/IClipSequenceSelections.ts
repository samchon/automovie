import type { ClipSequenceSelection } from "./ClipSequenceSelection";

/** Each channel's selection and whether any channels share a start search. */
export interface IClipSequenceSelections<Candidate> {
  readonly select: readonly ClipSequenceSelection<Candidate>[];
  readonly shared: boolean;
}
