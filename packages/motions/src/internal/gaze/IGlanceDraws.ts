/**
 * One turn's uniform draws in [0, 1), each by the glance's index and the draws
 * taken before it.
 */
export interface IGlanceDraws {
  duration: (index: number, drawn: number) => number;
  direction: (index: number, drawn: number) => number;
  side: (index: number, drawn: number) => number;

  /** What one draw takes from the participant's stream. */
  taken: number;
}
