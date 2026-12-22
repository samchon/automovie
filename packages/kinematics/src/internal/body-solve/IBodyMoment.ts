import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IBodyDemand } from "./IBodyDemand";
import type { prepareBodyRows } from "./prepareBodyRows";

/** One instant of the reference that the body must be able to show. */
export interface IBodyMoment {
  readonly time: number;
  /** Whether something begins or ends here, so that the change has a key. */
  readonly event: boolean;
  readonly subject: Reader.ISubject;
  readonly demand: IBodyDemand;
  readonly rows: ReturnType<typeof prepareBodyRows>;
}
