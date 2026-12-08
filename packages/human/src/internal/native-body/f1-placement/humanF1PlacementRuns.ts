import type {
  IAutoMovieHumanF1Placing,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_PLACING_PATHS } from "../f1-placing/HUMAN_F1_PLACING_PATHS";
import { HUMAN_F1_PLACING_POINTS } from "../f1-placing/HUMAN_F1_PLACING_POINTS";

/**
 * The segment each straight run of a family's path lies on, run `k` between centres `k` and `k + 1`: the bone that ends at the run's
 * far centre, which is that centre's segment, or that segment's parent when the centre is the segment's own origin (the elbow centre
 * ends the humerus's run and is the forearm's origin).
 */
export function humanF1PlacementRuns(family: string): string[] {
  const names: string[] | undefined = HUMAN_F1_PLACING_PATHS[family];
  if (names === undefined) throw new Error("f1 has no path for " + family);
  return names.slice(1).map((name: string): string => {
    const far: IAutoMovieHumanF1Placing.IPlaced = HUMAN_F1_PLACING_POINTS[name]!;
    const parent: string | null =
      HUMAN_F1_PLACING_CHAIN.find((joint: IAutoMovieHumanSegmentJoint): boolean => joint.name === far.frame)
        ?.parent ?? null;
    return far.local.every((x: number): boolean => x === 0) && parent !== null
      ? parent
      : far.frame;
  });
}
