import type { IFoundTouch } from "./IFoundTouch";

/** What has touched in one movement before the leg from which it goes on. */
export interface IHappened {
  /** The second at which the leg begins. Negative infinity at the begin of the staging. */
  readonly second: number;

  /** The touches up to that second. They are not looked for again. */
  readonly touches: readonly IFoundTouch[];
}
