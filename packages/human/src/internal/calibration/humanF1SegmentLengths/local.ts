import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placing, IAutoMovieHumanF1SegmentLengths } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import { AutoMovieHumanSegmentScaling } from "../../../generation/AutoMovieHumanSegmentScaling";

import { TOES } from "./TOES";
import { axes } from "./axes";
import { ratios } from "./ratios";

export function local(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  name: string,
): AutoMovieVector3Tuple {
  const placed: IAutoMovieHumanF1Placing.IPlaced | undefined = AutoMovieHumanF1Placing.POINTS[name];
  if (placed === undefined) throw new Error("f1 has no datum " + name);
  const k = ratios(fields);
  const { hand, foot } = axes();
  if (placed.frame === "hand")
    return AutoMovieHumanSegmentScaling.spread(
      hand[0],
      hand[1],
      k.handLength,
      k.handBreadth,
    )(placed.local);
  if (placed.frame === "foot")
    return AutoMovieHumanSegmentScaling.spread(
      foot[0],
      foot[1],
      k.footLength,
      k.footBreadth,
    )(placed.local);
  // The crown follows the head's height along the trunk's path; the rest of the head is rigid (`AutoMovieHumanF1TrunkLength`).
  if (name === "axisCrown")
    return k.headHeight === 1
      ? placed.local
      : [placed.local[0], placed.local[1] * k.headHeight, placed.local[2]];
  const end: RegExpMatchArray | null = name.match(/^([a-z]+)End$/);
  if (end !== null && placed.frame.endsWith(".distal")) {
    const ratio: number = TOES.includes(end[1]!)
      ? k.footLength
      : (k.phalanges[end[1]!]?.[2] ?? 1);
    return ratio === 1
      ? placed.local
      : AutoMovieHumanSegmentFrame.scale(placed.local, ratio);
  }
  return placed.local;
}
