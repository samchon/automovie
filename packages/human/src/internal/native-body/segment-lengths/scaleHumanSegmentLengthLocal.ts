import { AutoMovieEngineSolidVector } from "@automovie/engine";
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
 * Scale a named segment-local datum according to target segment lengths and
 * an injected reference specification.
 *
 * Anatomical basis (`Derived` + `Source`):
 * - Hand and foot datums spread linearly in their metacarpal / sole planes.
 * - `axisCrown` scales vertically along the cranial vault axis by `headHeight`.
 * - Distal digit pad endpoints (`<digit>End` on `*.distal`) scale by their
 *   distal phalanx ratio (fingers) or foot length ratio (toes).
 * - All other datums remain invariant in their owning segment frames.
 */
export function scaleHumanSegmentLengthLocal(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  reference: IAutoMovieHumanF1SegmentLengths.IFields,
  name: string,
  spec: IHumanSegmentLengthSpec,
  axes: IHumanExtremityAxes = readHumanExtremityAxes(
    spec.chain,
    spec.points,
    spec.directions,
  ),
): AutoMovieVector3Tuple {
  const placed: IAutoMovieHumanF1Placing.IPlaced | undefined = spec.points[name];
  if (placed === undefined) throw new Error("segment lengths: no datum " + name);
  const k: ReturnType<typeof computeHumanSegmentLengthRatios> =
    computeHumanSegmentLengthRatios(fields, reference, spec.fingers);
  if (placed.frame === "hand")
    return humanSegmentScalingSpread(
      axes.hand[0],
      axes.hand[1],
      k.handLength,
      k.handBreadth,
    )(placed.local);
  if (placed.frame === "foot")
    return humanSegmentScalingSpread(
      axes.foot[0],
      axes.foot[1],
      k.footLength,
      k.footBreadth,
    )(placed.local);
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
      : AutoMovieEngineSolidVector.scale(placed.local, ratio);
  }
  return placed.local;
}
