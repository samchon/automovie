import type { IAutoMovieLoftContract } from "../../construction/assembly/IAutoMovieLoftContract";
import type { IAutoMovieViewAxis } from "../../construction/chart/IAutoMovieViewAxis";
import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieHumanBodyLaw } from "../body/IAutoMovieHumanBodyLaw";
import type { IAutoMovieHumanTrunkInputs } from "../body/IAutoMovieHumanTrunkInputs";
import type { IAutoMovieHumanHeadInputs } from "../head/IAutoMovieHumanHeadInputs";
import type { IAutoMovieHumanHeadPlacement } from "../head/IAutoMovieHumanHeadPlacement";
import type { IAutoMovieHumanTrunkNeckSeat } from "../head/IAutoMovieHumanTrunkNeckSeat";
import type { IAutoMovieHumanLimbRest } from "../limb/IAutoMovieHumanLimbRest";
import type { IAutoMovieHumanParameters } from "../parameters/IAutoMovieHumanParameters";
import type { IAutoMovieHumanNeckSource } from "./IAutoMovieHumanNeckSource";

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

    /** The neck and head placement that both the head and trunk joints read. */
    common(): IAutoMovieResult<ICommon, IAutoMovieGeometryError, null>;

    /** Where the neck meets the trunk. */
    neckSeat(): IAutoMovieResult<IAutoMovieHumanTrunkNeckSeat.ISeat, IAutoMovieGeometryError, null>;

    /** The arm, hand, leg and foot joints of each side. */
    limbRest(): IAutoMovieHumanLimbRest.IOutput;
  }

  /** Resolved measurements of each body region. */
  export interface IInput {
    /** The person's parameters. */
    params: IAutoMovieHumanParameters;

    /** Arm, leg and foot measurements. */
    limbs: IAutoMovieHumanBodyLaw.ILimbInputs;

    /** Head and neck measurements. */
    headInputs: IAutoMovieHumanHeadInputs;

    /** Trunk measurements. */
    trunkInputs: IAutoMovieHumanTrunkInputs;
  }

  /** The neck and head placement of {@link IOriginal.common}. */
  export interface ICommon {
    /** The measured neck. */
    readonly neckSource: IAutoMovieHumanNeckSource.IOutput;

    /** The axis through the neck and head, from the neck base to the vertex. */
    readonly axis: IAutoMovieViewAxis.IAxis;

    /** The head's placed landmarks and neck. */
    readonly pose: IAutoMovieHumanHeadPlacement.IOutput;
  }
}
