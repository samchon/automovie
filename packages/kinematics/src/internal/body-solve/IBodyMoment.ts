import type { IBodyDemand } from "./IBodyDemand";
import type { prepareBodyRows } from "./prepareBodyRows";

/** One instant of the reference that the body must be able to show. */
export interface IBodyMoment {
  readonly time: number;
  /** Whether something begins or ends here, so that the change has a key. */
  readonly event: boolean;
  /** Whether this is the left limit of its time. */
  readonly left: boolean;
  /**
   * The change that takes the reference here back to the left limit of the same
   * time, null where one change serves both.
   */
  readonly jump: Float64Array | null;
  readonly demand: IBodyDemand;
  readonly rows: ReturnType<typeof prepareBodyRows>;
}
