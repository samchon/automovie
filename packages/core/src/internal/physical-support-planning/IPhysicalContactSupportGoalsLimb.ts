import type {
  IAutoMovieFootfallPattern,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  preparePhysicalRecoveryLimbSwing,
} from "../physical-recovery-steps/preparePhysicalRecoveryLimbSwing";
import type {
  IPhysicalContactSupportGoalsShape,
} from "./IPhysicalContactSupportGoalsShape";
import type {
  IPhysicalContactSupportGoalsWitness,
} from "./IPhysicalContactSupportGoalsWitness";

export interface IPhysicalContactSupportGoalsLimb {
  limb: IAutoMovieFootfallPattern["limbs"][number];
  contacts: readonly string[];
  identity: number;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  witnesses: readonly IPhysicalContactSupportGoalsWitness[];
  shapes: readonly IPhysicalContactSupportGoalsShape[];
  swing: ReturnType<
    typeof preparePhysicalRecoveryLimbSwing
  >;
}
