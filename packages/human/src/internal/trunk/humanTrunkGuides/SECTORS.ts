import type { IAutoMovieHumanTrunkGuides, IAutoMovieHumanTrunkSection } from "@automovie/interface";

import { SHARE } from "./SHARE";

export const SECTORS: readonly IAutoMovieHumanTrunkGuides.ISector[] = [
  {
    name: "trunk.sternal",
    side: "front",
    guides: ["frontMidline", "bustLine"],
    folded: true,
    shares: (): [number, number] => [0, SHARE.bustLine],
  },
  {
    name: "trunk.pectoral",
    side: "front",
    guides: ["bustLine", "anteriorAxillary"],
    folded: true,
    shares: (s: IAutoMovieHumanTrunkSection): [number, number] => [
      SHARE.bustLine,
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
      s.posterior ?? SHARE.posteriorAxillary,
    ],
  },
  {
    name: "trunk.scapular",
    side: "back",
    guides: ["posteriorAxillary", "scapular"],
    folded: true,
    shares: (s: IAutoMovieHumanTrunkSection): [number, number] => [
      s.posterior ?? SHARE.posteriorAxillary,
      SHARE.scapular,
    ],
  },
  {
    name: "trunk.erector",
    side: "back",
    guides: ["scapular", "backMidline"],
    folded: true,
    shares: (): [number, number] => [SHARE.scapular, 0],
  },
];
