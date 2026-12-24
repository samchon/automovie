import type { IAutoMovieHumanParameters } from "@automovie/interface";

/**
 * Leave out what a person wears on the surface.
 *
 * Skin preparation reads neither the appearance nor the pigmentation, so two
 * people who differ only in those have equal bare parameters and one prepared
 * skin.
 */
export function bareHumanParameters(
  parameters: Readonly<IAutoMovieHumanParameters>,
): IAutoMovieHumanParameters {
  const bare: IAutoMovieHumanParameters = { ...parameters };
  delete bare.appearance;
  delete bare.pigmentation;
  return bare;
}
