import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * The joints of a digit, proximal to distal.
 * Parameter side: The hand.
 * Parameter name: The digit, capitalised as the rig spells it.
 * Returns: The bones.
 */
export function readHumanDigitBones(
  side: AutoMovieHumanSide,
  name: string,
): AutoMovieHumanoidBone[] {
  const segments: readonly string[] =
    name === "Thumb"
      ? ["Metacarpal", "Proximal", "Distal"]
      : ["Proximal", "Intermediate", "Distal"];
  return segments.map(
    (s: string): AutoMovieHumanoidBone =>
      `${side}${name}${s}` as AutoMovieHumanoidBone,
  );
}
