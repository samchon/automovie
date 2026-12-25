/** Vertical coordinate of a named section centre in the wearer's frame, in metres. */
export interface IAutoMovieGarmentSectionHeight {
  readonly type: "section-height";
  /** Resolve on the requested dressing. Without this section the figure has no value, which a finding tells. */
  readonly section: string;
}
