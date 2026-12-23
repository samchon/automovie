/**
 * A named point or range on a shot's source clock for editorial or conditioning
 * metadata.
 */
export interface IAutoMovieEditorialMarker {
  /** Id, unique within the owning shot. */
  id: string;

  /** Nonblank label copied to every retained play. */
  label: string;

  /** Start in shot-local seconds, in `[0, duration)`. */
  startSeconds: number;

  /**
   * End in shot-local seconds, in `[startSeconds, duration]`. Equal to start
   * for a point.
   */
  endSeconds: number;

  /**
   * Color by which an editing application shows the marker. OpenTimelineIO names
   * `PINK`, `RED`, `ORANGE`, `YELLOW`, `GREEN`, `CYAN`, `BLUE`, `PURPLE`,
   * `MAGENTA`, `BLACK` and `WHITE` and permits other text. Omit it to leave the
   * color to the application.
   */
  color?: string;

  /** Note for the editor beside the label. Omit it for none. */
  comment?: string;
}
