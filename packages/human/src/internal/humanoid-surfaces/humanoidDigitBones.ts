import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

export function humanoidDigitBones(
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
