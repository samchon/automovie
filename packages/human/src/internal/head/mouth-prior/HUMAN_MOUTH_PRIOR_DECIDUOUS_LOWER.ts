import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

/**
 * Primary (deciduous) mandibular quadrant, central incisor first, millimetres
 * (Wheeler's Dental Anatomy, Physiology and Occlusion, Table 3-1, after Black).
 */
export const HUMAN_MOUTH_PRIOR_DECIDUOUS_LOWER: readonly IAutoMovieHumanMouthPrior.ITooth[] = [
  {
    name: "centralIncisor",
    width: 4.2,
    depth: 4.0,
    height: 5.0,
    neck: 3.0,
    kind: "incisor",
  },
  {
    name: "lateralIncisor",
    width: 4.1,
    depth: 4.0,
    height: 5.2,
    neck: 3.0,
    kind: "incisor",
  },
  {
    name: "canine",
    width: 5.0,
    depth: 4.8,
    height: 6.0,
    neck: 3.7,
    kind: "canine",
  },
  {
    name: "firstMolar",
    width: 7.7,
    depth: 7.0,
    height: 6.0,
    neck: 6.5,
    kind: "molar",
  },
  {
    name: "secondMolar",
    width: 9.9,
    depth: 8.7,
    height: 5.5,
    neck: 7.2,
    kind: "molar",
  },
];
