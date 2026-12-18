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
   * (`geometry.py`) reads `Align`; the one `align` names when absent.
   */
  own?: "start" | "center" | "end";

  /**
   * Free length between it and its mirror about that point, metres, such as two
   * chairs `apart` about the middle of a table, one with its `end` and the other
   * with its `start` at the `center`. It then lies half of that length before the
   * point when its own point is its `end`, and after it when its `start`; its own
   * point must be one of them. None when absent.
   *
   * @minimum 0
   */
  apart?: number;

  /** Shift along the run from there, metres; none when absent. */
  offset?: number;
}
