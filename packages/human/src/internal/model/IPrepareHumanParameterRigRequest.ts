import type { IAutoMovieCompilerStorage } from "@automovie/interface";

import type { placeHumanRig } from "./placeHumanRig";

/** Request to hydrate or build and persist a calibrated Human parameter rig. */
export interface IPrepareHumanParameterRigRequest {
  /** Content-addressed host storage owned by the compiler session. */
  readonly storage: IAutoMovieCompilerStorage;

  /** Admitted Human parameters (pose omitted). */
  readonly input: placeHumanRig.IInput;

  /** Compiler bundle/SDK identity digest that bounds provenance validity. */
  readonly sdkIdentity: string;

  /** Canonical digest function matching the compiler database codec. */
  readonly digest: (value: unknown) => string;

  /** Force a fresh calibration and overwrite any existing stored entry. */
  readonly replace?: boolean;
}
