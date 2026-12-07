import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { ContactPoint } from "./ContactPoint";

/** One displayed support point and its carrier frame. */
export interface ISupportSample {
  readonly point: ContactPoint;
  readonly frame?: IAutoMovieRigidTransform;
}
