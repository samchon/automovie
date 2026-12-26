import type { ITouch } from "./ITouch";

/** A touch that a played movement has shown, in names that hold in every reading of its staging. */
export interface IFoundTouch extends Pick<ITouch, "second" | "a" | "b"> {
  /** The name of the statement that says what both do as they touch, by `addressKey`. */
  readonly meeting: string;

  /**
   * The name of the moment at which a goal brings both together, by `momentKeys`, or `null` for a
   * touch that was found on the way. A touch with a moment stays at it when that gets another second.
   */
  readonly moment: string | null;

  /** End of the observed bracket for a touch accepted before the zero. A response can shift that zero. */
  readonly through?: number;

  /** The second at which the pull between two that stuck together parts them, or `null` when none does. */
  readonly until: number | null;
}
