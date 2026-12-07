import type { IAutoMovieHumanDigitProfile } from "@automovie/interface";

/** Average the lateral width and mean palm-to-back reach at one station. */
export function humanDigitProfileReadDigitJointRadius(
  input: IAutoMovieHumanDigitProfile.IInput,
  station: number,
): number {
  const [width, palmar, dorsal] = input.base(station);
  return (width + (palmar + dorsal) / 2) / 2;
}
