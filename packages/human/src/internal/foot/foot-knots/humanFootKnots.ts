import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootGuide,
  IAutoMovieHumanFootKnots,
  IAutoMovieHumanFootWebLine,
} from "@automovie/interface";

import { humanFootAchillesKnots } from "../foot-achilles/humanFootAchillesKnots";
import { humanFootColumnKnots } from "../foot-column/humanFootColumnKnots";
import { humanFootCrestForefootKnots } from "../foot-crest-forefoot/humanFootCrestForefootKnots";
import { humanFootGuideFanned } from "../foot-guide/humanFootGuideFanned";
import { humanFootHeelCornerKnots } from "../foot-heel-corner/humanFootHeelCornerKnots";
import { humanFootLateralForefootKnots } from "../foot-lateral-forefoot/humanFootLateralForefootKnots";

/**
 * A region's knots as world points, front to back.
 *
 * @param frame The foot's frame.
 * @param line The foot's web line.
 * @returns The knots.
 */
export function humanFootKnots(
  region: IAutoMovieHumanFootKnots.Region,
  frame: IAutoMovieHumanFootFrame.IFrame,
  line: IAutoMovieHumanFootWebLine.IWebLine,
): AutoMovieVector3Tuple[] {
  switch (region) {
    case "crestForefoot":
      return humanFootCrestForefootKnots(frame);
    case "crestAnkle":
      return ANKLE.map(
        (q: readonly [number, number, number]): AutoMovieVector3Tuple =>
          frame.at(q[0], q[1], q[2] * frame.H),
      );
    case "lateralForefoot":
      return humanFootLateralForefootKnots(frame, line);
    case "lateralColumn":
      return humanFootColumnKnots("lateral", frame, line);
    case "medialColumn":
      return humanFootColumnKnots("medial", frame, line);
    case "lateralHeel":
    case "medialForefoot":
    case "medialNavicular":
      return humanFootGuideFanned(frame, line, FANNED[region]);
    case "heelCornerLateral":
      return humanFootHeelCornerKnots(frame, 1);
    case "heelCornerMedial":
      return humanFootHeelCornerKnots(frame, -1);
    case "achillesLateral":
      return humanFootAchillesKnots(frame, 1);
    case "achillesMedial":
      return humanFootAchillesKnots(frame, -1);
    case "contactLateralBall":
    case "contactLateralMidfoot":
    case "contactLateralHeel":
    case "contactMedialBall":
    case "contactMedialMidfoot":
    case "contactMedialHeel":
      return FLOOR[region].map(
        (q: readonly [number, number]): AutoMovieVector3Tuple =>
          frame.at(q[0], q[1], 0),
      );
  }
}

/**
 * The contact regions' knots on the floor, front first: `[a, u]` in foot lengths and breadths.
 */
const FLOOR: Readonly<
  Record<
    | "contactLateralBall"
    | "contactLateralMidfoot"
    | "contactLateralHeel"
    | "contactMedialBall"
    | "contactMedialMidfoot"
    | "contactMedialHeel",
    readonly (readonly [number, number])[]
  >
> = {
  contactLateralBall: [
    [0.86, 0.6],
    [0.8, 0.61],
    [0.75, 0.77],
    [0.7, 0.91],
    [0.6, 0.93],
  ],
  contactLateralMidfoot: [
    [0.5, 0.845],
    [0.4, 0.78],
    [0.3, 0.72],
    [0.2, 0.7],
  ],
  contactLateralHeel: [
    [0.1, 0.61],
    [0.075, 0.58],
  ],
  contactMedialBall: [
    [0.86, 0.19],
    [0.8, 0.17],
    [0.75, 0.155],
    [0.7, 0.19],
    [0.6, 0.5],
  ],
  contactMedialMidfoot: [
    [0.5, 0.6],
    [0.4, 0.515],
    [0.3, 0.405],
    [0.2, 0.29],
  ],
  contactMedialHeel: [
    [0.1, 0.28],
    [0.075, 0.3335],
  ],
};

/**
 * The crest's knots up the ankle's front, lowest first: `[a, u, eta]`, eta in lateral malleolus heights.
 */
const ANKLE: readonly (readonly [number, number, number])[] = [
  [0.406, 0.39, 1.2],
  [0.377, 0.39, 1.4621],
];

/**
 * The border regions' knots read in the fan's own planes (`AutoMovieHumanFootGuide.fanned`): `[share, a, u, y / L, y / H]`.
 */
const FANNED: Readonly<
  Record<
    "lateralHeel" | "medialForefoot" | "medialNavicular",
    readonly IAutoMovieHumanFootGuide.IFanKnot[]
  >
> = {
  lateralHeel: [
    [0.55, 0.276, 0.8411, 0.069, 0.2511],
    [0.6, 0.2221, 0.8275, 0.0651, 0.2321],
    [0.65, 0.1593, 0.8028, 0.082, 0.2774],
  ],
  medialForefoot: [
    [0, 0.8598, 0.0213, 0.0429, 0.1606],
    [0.05, 0.7926, 0.0124, 0.0504, 0.184],
    [0.1, 0.7293, 0.0001, 0.0585, 0.2096],
    [0.15, 0.6657, 0.0119, 0.0651, 0.2366],
    [0.2, 0.6054, 0.0289, 0.0827, 0.3071],
    [0.25, 0.55, 0.0405, 0.0996, 0.3621],
    [0.3, 0.5025, 0.0431, 0.1139, 0.4218],
    [0.35, 0.4628, 0.0417, 0.1181, 0.437],
    [0.4, 0.4291, 0.0422, 0.123, 0.4551],
    [0.45, 0.3976, 0.0452, 0.1287, 0.4751],
  ],
  medialNavicular: [
    [0.5, 0.3653, 0.0477, 0.1516, 0.5238],
    [0.55, 0.3304, 0.0475, 0.1453, 0.5411],
    [0.6, 0.3139, 0.0489, 0.1895, 0.7076],
    [0.65, 0.298, 0.0484, 0.2203, 0.796],
  ],
};
