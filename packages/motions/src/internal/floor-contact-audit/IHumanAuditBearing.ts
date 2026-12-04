import type { HumanAuditFloor } from "./HumanAuditFloor";

/** A declared bearing window with its precomputed time and floor readers. */
export interface IHumanAuditBearing {
  /**
   * Its first film second.
   */
  start: number;

  /**
   * Where it ends, film seconds.
   */
  end: number;

  /**
   * Whether it holds a film second.
   */
  holds: (t: number) => boolean;

  /**
   * The ground it bears on; null for a prop or a person.
   */
  ground: HumanAuditFloor | null;
}
