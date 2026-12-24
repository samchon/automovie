import type { AutoMovieHumanoidBone } from "@automovie/interface";

export function humanoidDigitBones(
  digit: `${"left" | "right"}${"Thumb" | "Index" | "Middle" | "Ring" | "Little"}`,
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
