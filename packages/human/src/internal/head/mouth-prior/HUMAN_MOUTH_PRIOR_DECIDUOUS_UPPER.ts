import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

/**
 * Primary (deciduous) maxillary quadrant, central incisor first, millimetres
 * (Wheeler's Dental Anatomy, Physiology and Occlusion, Table 3-1, after Black).
 */
export const HUMAN_MOUTH_PRIOR_DECIDUOUS_UPPER: readonly IAutoMovieHumanMouthPrior.ITooth[] = [
  {
    name: "centralIncisor",
    width: 6.5,
    depth: 5.0,
    height: 6.0,
    neck: 4.5,
    kind: "incisor",
  },
  {
    name: "lateralIncisor",
    width: 5.1,
    depth: 4.0,
    height: 5.6,
    neck: 3.7,
    kind: "incisor",
  },
  {
    name: "canine",
    width: 7.0,
    depth: 7.0,
    height: 6.5,
    neck: 5.1,
    kind: "canine",
  },
  {
    name: "firstMolar",
    width: 7.3,
    depth: 8.5,
    height: 5.1,
    neck: 4.8,
    kind: "molar",
  },
  {
    name: "secondMolar",
    width: 8.2,
    depth: 10.0,
    height: 5.7,
    neck: 6.4,
    kind: "molar",
  },
];
