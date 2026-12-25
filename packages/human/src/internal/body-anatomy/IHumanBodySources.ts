import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import type { IHumanSkeletonLaw } from "../head/IHumanSkeletonLaw";
import type { IHumanLimbRest } from "../kinematics/IHumanLimbRest";
import type { IHumanBodyLaw } from "./IHumanBodyLaw";

/**
 * The measured inputs of one person's rig and the placements that several
 * joints share. Lengths are calibration millimetres.
 */
export namespace IHumanBodySources {
  /** One person's resolved inputs with their shared placements. */
  export interface IOriginal extends IInput {
    /** Stature in calibration mm. */
    readonly stature: number;

    /** Findings that placing the hands and the skeleton reports. */
    readonly diagnostics: IAutoMovieLoftContract.IDiagnostic[];

    /** The neck and head joints that the head, trunk and shoulders read. */
    readonly headJoints: IHumanSkeletonLaw.IHead;

    /** The left shoulder point and the shoulder joint's centre under it. */
    readonly shoulder: IHumanLimbRest.IShoulder;

    /** The arm, hand, leg and foot joints of each side. */
    limbRest(): IHumanLimbRest.IOutput;
  }

  /** Resolved measurements of each body region. */
  export interface IInput {
    /** The person's parameters. */
    params: IAutoMovieHumanParameters;

    /** Every body measure, supplied or derived. */
    measures: IAutoMovieHumanBodyMeasures;

    /** Every head measure, supplied or derived. */
    head: IAutoMovieHumanHeadIdentity;

    /** Arm, leg and foot measurements. */
    limbs: IHumanBodyLaw.ILimbInputs;
  }
}
