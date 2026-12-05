/**
 * A reading's worst violation past its slack: its excess, what it is, the
 * refusal's axis, the waypoint it is read at (an interval's first, for a step
 * or a sweep) and the term it breaks: `speed`, `swept`, `site`, `lift`,
 * `limit`, `probe`, `embedded` or `crossing`, empty when none does.
 */
export interface IWorst {
  /**
   * The excess past the slack: millimetres, or coordinate units.
   */
  value: number;

  /**
   * Its words, for a refusal.
   */
  what: string;

  /**
   * The refusal's axis: `duration`, `target` or `region`.
   */
  axis: string;

  /**
   * The waypoint it is read at.
   */
  at: number;

  /**
   * The term it breaks; empty when none does.
   */
  term: string;
}
