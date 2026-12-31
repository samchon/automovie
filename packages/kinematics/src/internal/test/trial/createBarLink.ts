import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieRigLink, IAutoMovieVector3 } from "@automovie/interface";

import { turnBy } from "./turnBy";

/**
 * A link whose solid is a capsule along one bar in its YZ plane.
 *
 * Its moment of inertia is `mass (gyration length)^2` about both axes square to
 * the bar and `mass radius^2 / 2` about the bar.
 */
export function createBarLink(props: {
  readonly id: string;
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly radius: number;
  readonly material: string;
  /** Kilograms. `null` where nobody knows it. */
  readonly mass: number | null;
  /** Share of the bar from `from` to the centre of mass. */
  readonly centre: number;
  /** Radius of gyration about the centre, share of the bar. */
  readonly gyration: number;
}): IAutoMovieRigLink {
  return testInputs.createBarLink(turnBy, props);
}
