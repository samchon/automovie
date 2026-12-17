import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import { humanF1PlacementFrame } from "../f1-placement/humanF1PlacementFrame";
import { createHumanStraightTrunkChart } from "../port-loop/createHumanStraightTrunkChart";
import type { IHumanF1Chart } from "./IHumanF1Chart";

/** Build F1's pelvis-anchored straight trunk chart via `createHumanStraightTrunkChart`. */
export function humanF1TrunkChart(
  placed: IAutoMovieHumanF1.IAssembly,
): (p: readonly number[]) => IHumanF1Chart {
  const pelvis: IAutoMovieHumanSegmentFrame = humanF1PlacementFrame(
    "pelvis",
    placed.frames,
  );
  return createHumanStraightTrunkChart(
    pelvis,
    placed.body.trunk.centres[0]!,
    placed.body.trunk.centres[1]!,
    placed.body.trunk.up,
  );
}
