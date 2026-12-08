import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieMotionCloth } from "../../../entity/AutoMovieMotionCloth";
import type { IClearAxisKey } from "./IClearAxisKey";

/** One completed cloth step with its capsule's root placement. */
export interface IExchangeFrame {
  readonly root: IAutoMovieRigidTransform;
  readonly axis: IClearAxisKey | undefined;
  readonly cloth: AutoMovieMotionCloth.ICapsuleExchangeSample;
}
