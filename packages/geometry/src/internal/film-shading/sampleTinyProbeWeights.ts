import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieSampleIrradianceVolume,
} from "@automovie/interface";

import {
  type IMotionKeyFraction,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  makeMotionKeyFraction,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { prepareIrradianceRead } from "./prepareIrradianceRead";

/**
 * Recover support near a grid plane and keep tiny weights until normalization.
 *
 * Each axis has one denominator shared by all corners. It cancels from the
 * weighted mean, so only the three integer numerators need multiplying.
 */
export function sampleTinyProbeWeights(
  { volume, point, normal }: IAutoMovieSampleIrradianceVolume.IProps,
): [number, number, number] {
  const { counts, min, probes } = volume;
  const pitch: IMotionKeyFraction = toMotionKeyFraction(volume.spacing);
  const xs: INode[] = nodes(point.x, min.x, counts.x);
  const ys: INode[] = nodes(point.y, min.y, counts.y);
  const zs: INode[] = nodes(point.z, min.z, counts.z);
  const sums: IMotionKeyFraction[] = [MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO];
  const rgb: [number, number, number] = [0, 0, 0];
  let read: ReturnType<typeof prepareIrradianceRead> = null;
  let total: bigint = 0n;
  for (const z of zs)
    for (const y of ys)
      for (const x of xs) {
        const probe: IAutoMovieIrradianceProbe | undefined =
          probes[x.index + counts.x * (y.index + counts.y * z.index)];
        if (!probe?.valid) continue;
        read ??= prepareIrradianceRead(normal);
        if (read === null) return [0, 0, 0];
        read(probe, rgb);
        const weight: IMotionKeyFraction = makeMotionKeyFraction(
          x.weight * y.weight * z.weight,
        );
        total += weight.numerator;
        for (let c: number = 0; c < 3; ++c)
          sums[c] = addMotionKeyFractions(
            sums[c]!,
            multiplyMotionKeyFractions(weight, toMotionKeyFraction(rgb[c]!)),
          );
      }
  if (total === 0n) return [0, 0, 0];
  const divisor: IMotionKeyFraction = makeMotionKeyFraction(total);
  for (let c: number = 0; c < 3; ++c)
    rgb[c] = roundMotionKeyFraction(divideMotionKeyFractions(sums[c]!, divisor));
  return rgb;

  function nodes(value: number, origin: number, count: number): INode[] {
    if (value <= origin || count === 1) return [{ index: 0, weight: 1n }];
    const { numerator, denominator }: IMotionKeyFraction = divideMotionKeyFractions(
      subtractMotionKeyFractions(toMotionKeyFraction(value), toMotionKeyFraction(origin)),
      pitch,
    );
    const lower: bigint = numerator / denominator;
    if (lower >= BigInt(count - 1)) return [{ index: count - 1, weight: 1n }];
    const index: number = Number(lower);
    const remainder: bigint = numerator % denominator;
    if (remainder === 0n) return [{ index, weight: 1n }];
    return [
      { index, weight: denominator - remainder },
      { index: index + 1, weight: remainder },
    ];
  }
}

interface INode {
  readonly index: number;
  readonly weight: bigint;
}
