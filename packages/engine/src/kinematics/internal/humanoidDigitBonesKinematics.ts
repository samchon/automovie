import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/*
 * A handed digit's base, middle and distal bones. The thumb starts at its
 * metacarpal because it has no intermediate phalanx; the casts only join a
 * closed digit name to a closed segment suffix of the humanoid vocabulary.
 */
export function humanoidDigitBonesKinematics(
  digit: AutoMovieHumanDigit,
): [AutoMovieHumanoidBone, AutoMovieHumanoidBone, AutoMovieHumanoidBone] {
  const thumb: boolean = digit.endsWith("Thumb");
  return [
    (thumb
      ? digit + "Metacarpal"
      : digit + "Proximal") as AutoMovieHumanoidBone,
    (thumb
      ? digit + "Proximal"
      : digit + "Intermediate") as AutoMovieHumanoidBone,
    (digit + "Distal") as AutoMovieHumanoidBone,
  ];
}
