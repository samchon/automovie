import { humanHeadFeaturesNames } from "../head-features/humanHeadFeaturesNames";

/**
 * Existing public regional-name protocol, before any host or source is
 * acquired. Nested/ear names are admitted requests for the existing whole
 * catalogue; listing them is neither a constructor nor a new S01
 * composition.
 */
export function humanHeadOriginalSourcesNames(): string[] {
  return [
    "head.mass",
    ...humanHeadFeaturesNames(),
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
