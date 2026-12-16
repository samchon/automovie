import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placing,
  IAutoMovieHumanF1SegmentLengths,
} from "@automovie/interface";

import { humanSegmentScalingSpread } from "../../kinematics/segment-scaling/humanSegmentScalingSpread";
import type { IHumanExtremityAxes } from "./IHumanExtremityAxes";
import type { IHumanSegmentLengthSpec } from "./IHumanSegmentLengthSpec";
import { computeHumanSegmentLengthRatios } from "./computeHumanSegmentLengthRatios";
import { readHumanExtremityAxes } from "./readHumanExtremityAxes";

/**
 * Bind dimensionless ratios and the two orthonormal spread transforms once.
 * The skeleton and every dependent landmark read the same measured generation.
 */
export function prepareHumanSegmentScale(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  reference: IAutoMovieHumanF1SegmentLengths.IFields,
  spec: IHumanSegmentLengthSpec,
  axes: IHumanExtremityAxes = readHumanExtremityAxes(
    spec.chain,
    spec.points,
    spec.directions,
  ),
): {
  ratios: ReturnType<typeof computeHumanSegmentLengthRatios>;
  hand: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
  foot: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;
  local: (name: string) => AutoMovieVector3Tuple;
} {
  const k: ReturnType<typeof computeHumanSegmentLengthRatios> =
    computeHumanSegmentLengthRatios(fields, reference, spec.fingers);
  const hand: ReturnType<typeof humanSegmentScalingSpread> = humanSegmentScalingSpread(
    axes.hand[0], axes.hand[1], k.handLength, k.handBreadth,
  );
  const foot: ReturnType<typeof humanSegmentScalingSpread> = humanSegmentScalingSpread(
    axes.foot[0], axes.foot[1], k.footLength, k.footBreadth,
  );

  function local(name: string): AutoMovieVector3Tuple {
    const placed: IAutoMovieHumanF1Placing.IPlaced | undefined = spec.points[name];
    if (placed === undefined) throw new Error("segment lengths: no datum " + name);
    if (placed.frame === "hand") return hand(placed.local);
    if (placed.frame === "foot") return foot(placed.local);
    if (name === "axisCrown")
      return k.headHeight === 1
        ? placed.local
        : [placed.local[0], placed.local[1] * k.headHeight, placed.local[2]];
    const end: RegExpMatchArray | null = name.match(/^([a-z]+)End$/);
    if (end !== null && placed.frame.endsWith(".distal")) {
      const ratio: number = spec.toes.includes(end[1]!)
        ? k.footLength
        : (k.phalanges[end[1]!]?.[2] ?? 1);
      return ratio === 1
        ? placed.local
        : AutoMovieCoreSolidVector.scale(placed.local, ratio);
    }
    return placed.local;
  }
  return { ratios: k, hand, foot, local };
}
