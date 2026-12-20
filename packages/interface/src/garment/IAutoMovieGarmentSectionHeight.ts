/** Vertical coordinate of a named section centre in the wearer's frame, in metres. */
export interface IAutoMovieGarmentSectionHeight {
  readonly type: "section-height";
  /** Resolve on the requested dressing. Refuse a missing section. */
  readonly section: string;
}
