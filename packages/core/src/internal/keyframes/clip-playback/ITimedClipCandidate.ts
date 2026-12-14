/** A candidate track with its clip's place and its start second. */
export interface ITimedClipCandidate {
  readonly clip: number;
  readonly track: { readonly start: number };
}
