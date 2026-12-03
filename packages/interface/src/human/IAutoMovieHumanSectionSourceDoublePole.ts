/** Closing points at both ends of the source axis. */
export interface IAutoMovieHumanSectionSourceDoublePole {
  /**
   * Discriminant selecting the lower end, upper end, or both ends of the
   * source axis.
   */
  end: "both";
  /** Lower pole station along the physical source axis, millimetres. */
  bottom: number;
  /** Upper pole station along the physical source axis, millimetres. */
  top: number;
}
