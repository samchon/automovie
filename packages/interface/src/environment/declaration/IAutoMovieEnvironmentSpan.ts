/**
 * Where something lies along a wall or a side.
 *
 * A wall runs from left to right for a person who stands in the room and faces
 * it, as Holodeck `362b8ed` sides pieces (`floor_objects.py`,
 * `place_alignment_center`, `place_edge`).
 */
export interface IAutoMovieEnvironmentSpan {
  /**
   * Which ends meet: the starts, the middles or the ends; the middles when
   * absent.
   */
  align?: "start" | "center" | "end";

  /** Shift along the run from there, metres; none when absent. */
  offset?: number;
}
