import type {
  IAutoMovieHumanDigitCrease,
  IAutoMovieHumanDigitProfile,
} from "@automovie/interface";

import { humanDigitCreaseLoci } from "../digit-crease/humanDigitCreaseLoci";
import { humanDigitProfileReadDigitJointRadius } from "./humanDigitProfileReadDigitJointRadius";

/**
 * The creases: Bridgman's four loci for a finger (the line starts at the
 * MCP), the two joints' for the thumb, each as wide as its nearest joint's
 * radius allows.
 * Parameter input: The digit's base and loci.
 */
export function humanDigitProfileCreasesOf(
  input: IAutoMovieHumanDigitProfile.IInput,
  reliefs?: readonly { radius: number }[],
): IAutoMovieHumanDigitCrease.IInput[] {
  const [j0, j1] = input.joints;
  const loci: readonly number[] = input.thumb
    ? [j1, j0]
    : humanDigitCreaseLoci([0, j0, j1]);
  function nearest(at: number): number {
    const index: number = Math.abs(at - j0) < Math.abs(at - j1) ? 0 : 1;
    return reliefs?.[index]?.radius ??
      humanDigitProfileReadDigitJointRadius(input, input.joints[index]!);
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
