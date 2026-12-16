import { humanHeadFeaturesNames } from "../head-features/humanHeadFeaturesNames";

/**
 * Regional names available before acquiring a host. Each ear is an
 * independent top-level source on the closed scalp.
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
        "nose.ala." + side,
        "nose.nostril." + side,
        "globe." + side,
        "fissure." + side,
      ],
    ),
  ];
}
