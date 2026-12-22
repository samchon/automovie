import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IBodyLoad } from "../body-solve/IBodyLoad";

export interface IPushPath {
  /** What the carrier gives back to the hands, null where nothing resists or no mass is measured. */
  readonly force: IBodyLoad.IForce | null;
  start: number;
  end: number;
  release: number;
  at(time: number): Frame;
}
