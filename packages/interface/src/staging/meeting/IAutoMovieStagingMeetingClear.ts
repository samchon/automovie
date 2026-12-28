import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/** They keep a distance. A smaller one is a violation. */
export interface IAutoMovieStagingMeetingClear {
  /** The variant. */
  readonly type: "clear";

  /**
   * Metres between both surfaces. Absent, the shared one.
   *
   * @minimum 0
   */
  readonly margin?: IAutoMovieStagingNumber;

  /**
   * Who leaves its way when they come too near. Absent, the one that reads the other.
   * When neither does, the one that stands later in the staging. Both where that does
   * not suffice.
   */
  readonly yields?: "a" | "b" | "both";
}
