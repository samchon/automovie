import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

/** Mandibular quadrant, central incisor first (Wheeler Table 1-1). */
export const HUMAN_MOUTH_PRIOR_LOWER: readonly IAutoMovieHumanMouthPrior.ITooth[] = [
  {
    name: "centralIncisor",
    width: 5.0,
    depth: 6.0,
    height: 9.0,
    neck: 3.5,
    kind: "incisor",
  },
  {
    name: "lateralIncisor",
    width: 5.5,
    depth: 6.5,
    height: 9.5,
    neck: 4.0,
    kind: "incisor",
  },
  {
    name: "canine",
    width: 7.0,
    depth: 7.5,
    height: 11.0,
    neck: 5.5,
    kind: "canine",
  },
  {
    name: "firstPremolar",
    width: 7.0,
    depth: 7.5,
    height: 8.5,
    neck: 5.0,
    kind: "premolar",
  },
  {
    name: "secondPremolar",
    width: 7.0,
    depth: 8.0,
    height: 8.0,
    neck: 5.0,
    kind: "premolar",
  },
  {
    name: "firstMolar",
    width: 11.0,
    depth: 10.5,
    height: 7.5,
    neck: 9.0,
    kind: "molar",
  },
  {
    name: "secondMolar",
    width: 10.5,
    depth: 10.0,
    height: 7.0,
    neck: 8.0,
    kind: "molar",
  },
];
