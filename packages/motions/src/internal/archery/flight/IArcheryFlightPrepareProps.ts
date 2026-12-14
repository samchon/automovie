import type { IAutoMovieEntity } from "@automovie/interface";

import type { IArcheryFlightTrajectoryInput } from "./IArcheryFlightTrajectoryInput";

/** An arrow entity and its ballistic flight inputs on the film clock. */
export interface IArcheryFlightPrepareProps<Link extends string> {
  /** The arrow entity whose root follows the ballistic flight and sticks on impact. */
  readonly entity: IAutoMovieEntity<Link>;

  /** Ballistic release parameters, targets and embedding depth. */
  readonly motion: IArcheryFlightTrajectoryInput;
}
