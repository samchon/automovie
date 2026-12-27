import type {
  AutoMovieHumanSex,
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootDimensions,
} from "@automovie/interface";

import type { IHumanFootFrame } from "../body-anatomy/IHumanFootFrame";
import { humanFootFrameOf } from "../foot/foot-frame/humanFootFrameOf";
import { humanFootHeadsOf } from "../foot/foot-heads/humanFootHeadsOf";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { HUMAN_MEASURE_TABLE } from "../measure-estimate/HUMAN_MEASURE_TABLE";

/**
 * Direction from the medial to the lateral malleolus over the floor, along and
 * across the foot's heading.
 *
 * The heading runs from the ankle to the second metatarsal's head. The places
 * of all four points are shares of the foot's length and breadth, so only the
 * ratio of the two turns the line. The head lies at the survey's share of the
 * length for the sex, and an unmeasured foot takes the survey's ratio too.
 *
 * @returns Components toward the toes and toward the outer side, not a unit
 *   vector.
 */
export function humanMalleolarLine(
  foot: Pick<IAutoMovieHumanFootDimensions, "footLength" | "footBreadth"> | undefined,
  sex: AutoMovieHumanSex,
): [ahead: number, outward: number] {
  const { malleoli } = HUMAN_FOOT_PRIOR_PRIOR;
  const { footBreadth, footLength, ballOfFootLength } = HUMAN_MEASURE_TABLE[sex];
  const breadth: number = foot
    ? foot.footBreadth / foot.footLength
    : footBreadth[0]! / footLength[0]!;
  const frame: IHumanFootFrame.IFrame = humanFootFrameOf({
    length: 1,
    breadth,
    ankle: 1,
    ball: ballOfFootLength[0]! / footLength[0]!,
  });
  const [toeAhead, , toeOutward]: AutoMovieVector3Tuple = humanFootHeadsOf(
    frame,
  ).heads[1]!;
  const [lateral, medial] = [
    frame.at(...malleoli.lateral, 0),
    frame.at(...malleoli.medial, 0),
  ];
  const [ahead, outward] = [lateral[0] - medial[0], lateral[2] - medial[2]];
  return [
    ahead * toeAhead + outward * toeOutward,
    outward * toeAhead - ahead * toeOutward,
  ];
}
