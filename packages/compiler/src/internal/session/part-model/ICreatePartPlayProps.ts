import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMoviePartClearance,
  IAutoMoviePartPlay,
  IAutoMoviePartPoseRequest,
  IAutoMoviePartUndecided,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieTransform,
} from "@automovie/interface";

/** Inputs used to construct one prepared `IAutoMoviePartPlay` handle. */
export interface ICreatePartPlayProps {
  readonly revision: number;
  readonly duration: number;
  readonly motion: IAutoMovieStagedMotion;
  readonly targetBody: string;
  readonly targetCompiled: IAutoMovieGeometryPartCompiled;
  readonly request: IAutoMoviePartPoseRequest;
  readonly attachmentMetadata?: ReadonlyMap<
    string,
    { readonly support: string; readonly base: string }
  >;

  /** Preordered riding child spaces evaluated on demand via `poseRidingPlaces` (#8811). */
  readonly ridingPlaces?: readonly ICreatePartPlayProps.IRidingPlace[];

  /** Prove how near bodies of the motion come to an opening, reusing the play's body index map. */
  readonly checkClearance: (
    input: IAutoMoviePartPlay.IClearanceInput,
    bodyIndexById: ReadonlyMap<string, number>,
  ) => IAutoMovieResult<
    IAutoMoviePartClearance,
    IAutoMovieError,
    IAutoMoviePartUndecided | null
  >;
}

export namespace ICreatePartPlayProps {
  /** Prepared riding child space metadata bound once per playback handle (#8811). */
  export interface IRidingPlace {
    readonly id: string;
    readonly parent: string | null;
    readonly part: readonly [string, ...string[]];
    readonly port: string | null;
    readonly restOffset: IAutoMovieRigidTransform;
    readonly carrierBody: string | null;
    readonly carrierLinkIndex: number;
    readonly carrierPortLocal: IAutoMovieTransform | null;
    readonly staticCarrierFrame: IAutoMovieRigidTransform;
  }
}
