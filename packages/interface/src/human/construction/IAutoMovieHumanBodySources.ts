import type { IAutoMovieLoftContract } from "../../construction/assembly/IAutoMovieLoftContract";
import type { IAutoMovieHumanBodyMeasures } from "../anthropometry/IAutoMovieHumanBodyMeasures";
import type { IAutoMovieHumanBodyLaw } from "../body/IAutoMovieHumanBodyLaw";
import type { IAutoMovieHumanHeadIdentity } from "../head/IAutoMovieHumanHeadIdentity";
import type { IAutoMovieHumanLimbRest } from "../limb/IAutoMovieHumanLimbRest";
import type { IAutoMovieHumanParameters } from "../parameters/IAutoMovieHumanParameters";
import type { IAutoMovieHumanSkeletonLaw } from "../skeleton/IAutoMovieHumanSkeletonLaw";

/**
 * The measured inputs of one person's rig and the placements that several
 * joints share. Lengths are calibration millimetres.
 */
export namespace IAutoMovieHumanBodySources {
  /** One person's resolved inputs with their shared placements. */
  export interface IOriginal extends IInput {
    /** Stature in calibration mm. */
    readonly stature: number;

    /** Findings that placing the hands and the skeleton reports. */
    readonly diagnostics: IAutoMovieLoftContract.IDiagnostic[];

    /** The neck and head joints that the head, trunk and shoulders read. */
    readonly headJoints: IAutoMovieHumanSkeletonLaw.IHead;

    /** The left shoulder point and the shoulder joint's centre under it. */
    readonly shoulder: IAutoMovieHumanLimbRest.IShoulder;

    /** The arm, hand, leg and foot joints of each side. */
    limbRest(): IAutoMovieHumanLimbRest.IOutput;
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
    limbs: IAutoMovieHumanBodyLaw.ILimbInputs;
  }
}
