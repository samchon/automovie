import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ILeggedArticulationKey } from "../leggedArticulation-operations/ILeggedArticulationKey";
import type { ILeggedFittedArticulationGoal } from "./ILeggedFittedArticulationGoal";

/** A limb's required key times, contact rates and per-second fit readers. */
export interface ILeggedFittedArticulationProps {
  times: readonly number[];
  rates: ReadonlyMap<number, ILeggedArticulationKey["rate"]>;
  fit(t: number): readonly IAutoMovieQuaternion[];
  goal(t: number): ILeggedFittedArticulationGoal;
  sample(
    t: number,
    rotations: readonly IAutoMovieQuaternion[],
  ): IAutoMovieRigidTransform;
}
