import type {
  IAutoMovieHumanBodyLane,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodyPreparation,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieHumanTrunkInputs,
} from "@automovie/interface";

import * as implementation from "../internal/body-anatomy/humanBodyPreparation";

/**
 * Requested original factories and explicit production completion.
 * The common local section and world frame precede either adjoining source.
 * Production adds actual head-owned bind records; only an explicit raw method
 * obtains a chain. Original lookup assembles no body tree or final skin.
 */
export namespace AutoMovieHumanBodyPreparation {
  /** Resolve the original common definitions without requesting head, body tree or raw geometry. */
  export function prepareSources(
    input: IAutoMovieHumanBodySources.IInput,
  ): IAutoMovieHumanBodySources.IOriginal {
    return implementation.prepareSources(input);
  }

  /** Explicit production preparation adds actual head/eye and whole bind records, before tree assembly. */
  export function of(
    input: IAutoMovieHumanBodySources.IInput,
  ): IAutoMovieHumanBodyPreparation.IOutput {
    return implementation.of(input);
  }

  /** Explicitly add actual head/eye and full skeleton metadata to the same originals; no raw request is made. */
  export function complete(
    original: IAutoMovieHumanBodySources.IOriginal,
  ): IAutoMovieHumanBodyPreparation.IOutput {
    return implementation.complete(original);
  }

  /** Prepare the same lazy original factories, without evaluating unrelated siblings. */
  export function bodyInput(
    context: IAutoMovieHumanBodySources.IOriginal,
  ): IAutoMovieHumanBodyLane.IInput {
    return implementation.bodyInput(context);
  }

  /** The production's two original tape passes, without raw lofts or face composition. */
  export function trunkSource(
    context: IAutoMovieHumanBodySources.IOriginal,
    input?: IAutoMovieHumanBodyLane.IInput,
  ): IAutoMovieHumanTrunkBuild.IOutput {
    return implementation.trunkSource(context, input);
  }

  /** Read one production original; null means an unrecognized request, not a successful missing part. */
  export function original(
    context: IAutoMovieHumanBodySources.IOriginal,
    name: string,
  ): IAutoMovieHumanSourceDefinition | null {
    return implementation.original(context, name);
  }

  /** Loft exactly the requested original once; failures keep their actual diagnostics, without a fallback or unrelated generation. */
  export function loft(
    context: IAutoMovieHumanBodySources.IOriginal,
    name: string,
  ): IAutoMovieHumanSourceRealization | null {
    return implementation.loft(context, name);
  }

  /** Resolve the same trunk input identities once at the canonical preparation boundary, in calibration mm. */
  export function trunkInputs(
    params: IAutoMovieHumanParameters,
    inputs: IAutoMovieHumanBodyLaw.ILimbInputs["legs"],
  ): IAutoMovieHumanTrunkInputs {
    return implementation.trunkInputs(params, inputs);
  }
}
