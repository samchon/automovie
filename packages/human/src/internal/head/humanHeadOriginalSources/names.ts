import { AutoMovieHumanHeadFeatures } from "../../../generation/AutoMovieHumanHeadFeatures";

export function names(): string[] {
  return [
    "head.mass",
    ...AutoMovieHumanHeadFeatures.names(),
    "nose.lobule",
    "philtrum",
    "sulcus.mentolabial",
    ...(["left", "right"] as const).flatMap(
      (side: "left" | "right"): string[] => [
        "auricle." + side,
        "ear.helix." + side,
        "ear.antihelix." + side,
        "ear.crus.superior." + side,
        "ear.crus.inferior." + side,
        "ear.concha." + side,
        "nose.ala." + side,
        "nose.nostril." + side,
        "globe." + side,
        "fissure." + side,
      ],
    ),
  ];
}
