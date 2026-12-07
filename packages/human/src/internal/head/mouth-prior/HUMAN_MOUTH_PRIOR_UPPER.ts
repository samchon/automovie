import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

/** Maxillary quadrant, central incisor first (Wheeler Table 1-1). */
export const HUMAN_MOUTH_PRIOR_UPPER: readonly IAutoMovieHumanMouthPrior.ITooth[] = [
  {
    name: "centralIncisor",
    width: 8.5,
    depth: 7.0,
    height: 10.5,
    neck: 7.0,
    kind: "incisor",
  },
  {
    name: "lateralIncisor",
    width: 6.5,
    depth: 6.0,
    height: 9.0,
    neck: 5.0,
    kind: "incisor",
  },
  {
    name: "canine",
    width: 7.5,
    depth: 8.0,
    height: 10.0,
    neck: 5.5,
    kind: "canine",
  },
  {
    name: "firstPremolar",
    width: 7.0,
    depth: 9.0,
    height: 8.5,
    neck: 5.0,
    kind: "premolar",
  },
  {
    name: "secondPremolar",
    width: 6.5,
    depth: 9.0,
    height: 8.5,
    neck: 5.0,
    kind: "premolar",
  },
  {
    name: "firstMolar",
    width: 10.0,
    depth: 11.0,
    height: 7.5,
    neck: 8.0,
    kind: "molar",
  },
  {
    name: "secondMolar",
    width: 9.0,
    depth: 11.0,
    height: 7.0,
    neck: 7.0,
    kind: "molar",
  },
];
