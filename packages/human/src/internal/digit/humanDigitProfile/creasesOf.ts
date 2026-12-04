import type { IAutoMovieHumanDigitCrease, IAutoMovieHumanDigitProfile } from "@automovie/interface";
import { AutoMovieHumanDigitCrease } from "../../../generation/AutoMovieHumanDigitCrease";

/*
 * The creases: Bridgman's four loci for a finger (the line starts at the
 * MCP), the two joints' for the thumb, each as wide as its nearest joint's
 * radius allows.
 * Parameter input: The digit's base and loci.
 */
export function creasesOf(
  input: IAutoMovieHumanDigitProfile.IInput,
): IAutoMovieHumanDigitCrease.IInput[] {
  const [j0, j1] = input.joints;
  function radiusAt(s: number): number {
    const [w, p, d] = input.base(s);

    return (w + (p + d) / 2) / 2;
  }
  const loci: readonly number[] = input.thumb
    ? [j1, j0]
    : AutoMovieHumanDigitCrease.loci([0, j0, j1]);
  function nearest(at: number): number {
    return radiusAt(Math.abs(at - j0) < Math.abs(at - j1) ? j0 : j1);
  }

  return loci
    .filter((at: number): boolean => at > input.root)
    .map(
      (at: number): IAutoMovieHumanDigitCrease.IInput => ({
        at,
        palmar: input.base(at)[1],
        radius: nearest(at),
      }),
    );
}
