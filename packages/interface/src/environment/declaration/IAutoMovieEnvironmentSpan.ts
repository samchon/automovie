/**
 * Where something lies along a wall or a side.
 *
 * A wall runs from left to right for a person who stands in the room and faces
 * it, as Holodeck `362b8ed` sides pieces (`floor_objects.py`,
 * `place_alignment_center`, `place_edge`).
 */
export interface IAutoMovieEnvironmentSpan {
  /** The point of the run that it lies at; the middle when absent. */
  align?: "start" | "center" | "end";

  /**
   * Its own point that lies there, as `to_align_offset` of build123d `1b696a9`
   * (`geometry.py`) reads `Align`; the one `align` names when absent. Two chairs
   * stand a gap apart about the middle of a table when one puts its `end` and the
   * other its `start` at the `center`, half the gap from it.
   */
  own?: "start" | "center" | "end";

  /** Shift along the run from there, metres; none when absent. */
  offset?: number;
}
