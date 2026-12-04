import type { IAutoMovieHumanHeadCompiled, IAutoMovieHumanHeadInputs, IAutoMovieHumanHeadLayout, IAutoMovieHumanNeckSource } from "@automovie/interface";
import { AutoMovieHumanHeadLandmarks } from "../../../generation/AutoMovieHumanHeadLandmarks";
import { AutoMovieHumanHeadVault } from "../../../generation/AutoMovieHumanHeadVault";

export function create(
  source: IAutoMovieHumanNeckSource.IOutput,
  inputs: IAutoMovieHumanHeadInputs,
): IAutoMovieHumanHeadLayout {
  const compiled: IAutoMovieHumanHeadCompiled =
    AutoMovieHumanHeadLandmarks.compile();
  const plan: IAutoMovieHumanHeadLayout = AutoMovieHumanHeadLandmarks.layout(
    compiled,
    inputs,
    source.head,
    source.scale,
    AutoMovieHumanHeadLandmarks.NONE,
  );
  plan.neck = {
    ...plan.neck,
    base: {
      girth: inputs.neckBase.girth * source.scale,
      cervicaleHeight: inputs.neckBase.cervicaleHeight * source.scale,
      sideNeckPointHeight: inputs.neckBase.sideNeckPointHeight * source.scale,
      suprasternaleHeight: inputs.neckBase.suprasternaleHeight * source.scale,

      // The harmonic neck has already been rigidly registered to this
      // shared input frame; shape-dependent posterior estimates do not
      // move the body's common C7 datum.
      cervicaleOrigin: inputs.neckBase.cervicaleOrigin * source.scale,
      priorCervicaleOrigin: source.registration.priorCervicaleX,
    },
  };
  plan.vault = AutoMovieHumanHeadVault.closing(plan);
  return plan;
}
