import { AutoMovieGeometryBinary64Operations } from "../../operations/AutoMovieGeometryBinary64Operations";
import { AutoMovieGeometryScalarArithmeticOperations } from "../../operations/AutoMovieGeometryScalarArithmeticOperations";
import { AutoMovieGeometrySolidBlend as Blend } from "../../geometry/solid/AutoMovieGeometrySolidBlend";
import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryUnitStepOperations } from "../../operations/AutoMovieGeometryUnitStepOperations";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";

import type { IRoundSplitBandFork } from "./IRoundSplitBandFork";
import type { RoundSplitBandForksCoefficients } from "./RoundSplitBandForksCoefficients";
import { replaceConstructionSurfaceJet } from "./replaceConstructionSurfaceJet";
import { roundSplitBandForksCorrection } from "./roundSplitBandForksCorrection";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const nearestCycle = AutoMovieGeometryScalarArithmeticOperations.nearestCycle;
const smootherstep = AutoMovieGeometryUnitStepOperations.smootherstep;
const smootherstepAcceleration = AutoMovieGeometryUnitStepOperations.smootherstepAcceleration;
const smootherstepRate = AutoMovieGeometryUnitStepOperations.smootherstepRate;

/**
 * Round the clock corners a split band carries from its exact loop.
 *
 * The exact loop has a clock corner where a host arc meets the median seam.
 * Carrying that loop with a station weight also carries the derivative jump
 * into the band. Remove the jump of each of its first two clock derivatives
 * using the rounded positive powers of clock distance from the fork.
 *
 * The rounding window grows cubically out of the exact loop, so the first two
 * station derivatives there keep their existing values. It spreads over at
 * most the world distance travelled across the band and the two windows stay
 * disjoint. The loop's carry weight ends through second order at the child.
 */
export function roundSplitBandForks(
  surface: IAutoMovieSolidSurface,
  length: number,
  corners: readonly IRoundSplitBandFork[],
): IAutoMovieSolidSurface {
  const turn: number = 2 * Math.PI;
  const forks = corners.map(({ clock, before, after, rightAtKnot }) => ({
    clock,
    rightAtKnot,
    speed: Math.max(
      Vector.norm(before.d1),
      Vector.norm(after.d1),
      (2 * length) / Math.PI,
    ),
    first: Vector.sub(after.d1, before.d1),
    second: Vector.sub(after.d2, before.d2),
  }));
  function jet(
    u: number,
    v: number,
  ): ReturnType<IAutoMovieSolidSurface["jet"]> {
    const sampled = surface.jet(u, v);
    if (!sampled.success || u <= 0 || u >= length) return sampled;
    const base = sampled.value;
    const s: number = u / length;
    const h: number = s * (3 - s * (3 - s));
    const dh: number = (3 * (1 - s) ** 2) / length;
    const ddh: number = (-6 * (1 - s)) / (length * length);
    for (const fork of forks) {
      const x: number = nearestCycle(v - fork.clock, 0, turn);
      const width: number = (u * h * h) / fork.speed;
      if (Math.abs(x) >= width) continue;
      const dw: number = (h * h + 2 * u * h * dh) / fork.speed;
      const ddw: number =
        (4 * h * dh + 2 * u * (dh * dh + h * ddh)) / fork.speed;
      const t: number = x / width;
      const positive: boolean = t > 0 || (t === 0 && fork.rightAtKnot);
      const blend: number[][] = Blend.basis((t + 1) / 2);
      const w: number = smootherstep(1 - s);
      const w1: number = -smootherstepRate(s) / length;
      const w2: number = -smootherstepAcceleration(s) / (length * length);
      const carry = (
        [p, u, v, uu, uv, vv]: RoundSplitBandForksCoefficients,
      ): RoundSplitBandForksCoefficients => [
        w * p,
        w * u + w1 * p,
        w * v,
        w * uu + 2 * w1 * u + w2 * p,
        w * uv + w1 * v,
        w * vv,
      ];
      const first = carry(
        roundSplitBandForksCorrection(
          1,
          t,
          width,
          dw,
          ddw,
          blend.map((b, k) => (b[5]! + 2 * b[4]!) / powBinary64(2, k)),
          positive,
        ),
      );
      const second = carry(
        roundSplitBandForksCorrection(
          2,
          t,
          width,
          dw,
          ddw,
          blend.map(
            (b, k) => (b[5]! / 2 + 2 * b[4]! + 4 * b[3]!) / powBinary64(2, k),
          ),
          positive,
        ),
      );
      const add = (
        value: AutoMovieVector3Tuple,
        k: 0 | 1 | 2 | 3 | 4 | 5,
      ): AutoMovieVector3Tuple =>
        Vector.combine([
          [1, value],
          [first[k], fork.first],
          [second[k], fork.second],
        ]);
      return {
        ...sampled,
        value: {
          p: add(base.p, 0),
          u: add(base.u, 1),
          v: add(base.v, 2),
          uu: add(base.uu, 3),
          uv: add(base.uv, 4),
          vv: add(base.vv, 5),
        },
      };
    }
    return sampled;
  }
  const readSurface1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(surface);
  const roundedSurface: IAutoMovieSolidSurface = replaceConstructionSurfaceJet(
    surface,
    jet,
  );
  solidSurfaceJet1.set(
    roundedSurface,
    (
      u: number,
      v: number,
    ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
      if (u <= 0 || u >= length)
        return readSurface1 !== undefined
          ? readSurface1(u, v)
          : surface.jet(u, v);
      const s: number = u / length;
      const h: number = s * (3 - s * (3 - s));
      let insideFork: boolean = false;
      for (let i: number = 0; i < forks.length; ++i) {
        const fork = forks[i]!;
        const x: number = nearestCycle(v - fork.clock, 0, turn);
        const width: number = (u * h * h) / fork.speed;
        if (Math.abs(x) < width) {
          insideFork = true;
          break;
        }
      }
      if (!insideFork)
        return readSurface1 !== undefined
          ? readSurface1(u, v)
          : surface.jet(u, v);
      const full: ReturnType<IAutoMovieSolidSurface["jet"]> = jet(u, v);
      if (!full.success) return full;
      return {
        ...full,
        value: { p: full.value.p, u: full.value.u, v: full.value.v },
      };
    },
  );
  return roundedSurface;
}
