import type {
  IAutoMovieHumanTrunkGuides,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { HUMAN_TRUNK_GUIDES_SHARE } from "./HUMAN_TRUNK_GUIDES_SHARE";

/** The left side's sectors, each after the guide of the same index. */
export const HUMAN_TRUNK_GUIDES_SECTORS: readonly IAutoMovieHumanTrunkGuides.ISector[] = [
  {
    name: "trunk.sternal",
    side: "front",
    guides: ["frontMidline", "bustLine"],
    folded: true,
    shares: (): [number, number] => [0, HUMAN_TRUNK_GUIDES_SHARE.bustLine],
  },
  {
    name: "trunk.pectoral",
    side: "front",
    guides: ["bustLine", "anteriorAxillary"],
    folded: true,
    shares: (s: IAutoMovieHumanTrunkSection): [number, number] => [
      HUMAN_TRUNK_GUIDES_SHARE.bustLine,
      s.anterior,
    ],
  },
  {
    name: "trunk.anteriorFlank",
    side: "front",
    guides: ["anteriorAxillary", "midAxillary"],
    folded: false,
    shares: (s: IAutoMovieHumanTrunkSection): [number, number] => [
      s.anterior,
      1,
    ],
  },
  {
    name: "trunk.posteriorFlank",
    side: "back",
    guides: ["midAxillary", "posteriorAxillary"],
    folded: false,
    shares: (s: IAutoMovieHumanTrunkSection): [number, number] => [
      1,
      s.posterior ?? HUMAN_TRUNK_GUIDES_SHARE.posteriorAxillary,
    ],
  },
  {
    name: "trunk.scapular",
    side: "back",
    guides: ["posteriorAxillary", "scapular"],
    folded: true,
    shares: (s: IAutoMovieHumanTrunkSection): [number, number] => [
      s.posterior ?? HUMAN_TRUNK_GUIDES_SHARE.posteriorAxillary,
      HUMAN_TRUNK_GUIDES_SHARE.scapular,
    ],
  },
  {
    name: "trunk.erector",
    side: "back",
    guides: ["scapular", "backMidline"],
    folded: true,
    shares: (): [number, number] => [HUMAN_TRUNK_GUIDES_SHARE.scapular, 0],
  },
];
