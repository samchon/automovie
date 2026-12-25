import type {
  IAutoMovieRigPose,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { ClinicalAxis } from "../../internal/humanoid-rom/ClinicalAxis";

/** A joint of a drawn person by the angles that the clinic reads. */
export interface IHumanClinicalJoint {
  readonly bone: string;

  /** The angles that have a range, with it in degrees. */
  readonly axes: readonly (IAutoMovieRigRange & { readonly id: ClinicalAxis })[];

  /** State the joint at some of its angles. One that is left out stays at rest. */
  readonly state: (
    angles: Readonly<Partial<Record<ClinicalAxis, number>>>,
  ) => readonly IAutoMovieRigPose.IValue[];
}
