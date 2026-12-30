import type {
  IAutoMovieBinary64Dyadic,
  IAutoMovieProceduralSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import type { ProceduralProjection } from "./ProceduralProjection";

/**
 * Retain a point in metres when an intermediate product or quotient would
 * lose its range. A piece supplies rotated UVs and its shift in features.
 */
export function exactProceduralProjection(
  point: readonly [number, number, number],
  scale: number,
  piece?: IAutoMovieProceduralSurface.IPiece,
  shift?: readonly [number, number, number],
): ProceduralProjection {
  function times(
    a: IAutoMovieBinary64Dyadic,
    value: number,
  ): IAutoMovieBinary64Dyadic {
    const b: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(value);
    return {
      significand: a.significand * b.significand,
      exponent: a.exponent + b.exponent,
    };
  }
  function plus(
    a: IAutoMovieBinary64Dyadic,
    b: IAutoMovieBinary64Dyadic,
  ): IAutoMovieBinary64Dyadic {
    if (a.significand === 0n) return b;
    if (b.significand === 0n) return a;
    const exponent: number = Math.min(a.exponent, b.exponent);
    return {
      significand:
        (a.significand << BigInt(a.exponent - exponent)) +
        (b.significand << BigInt(b.exponent - exponent)),
      exponent,
    };
  }
  const size: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(scale);
  let x: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(point[0]);
  let y: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(point[1]);
  let z: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(point[2]);
  if (piece !== undefined) {
    const { transform, tile }: IAutoMovieProceduralSurface.IPiece = piece;
    x = times(
      plus(times(x, transform.scale.x), decomposeFiniteBinary64(transform.offset.x)),
      tile.u,
    );
    y = times(
      plus(times(y, transform.scale.y), decomposeFiniteBinary64(transform.offset.y)),
      tile.v,
    );
    if (shift !== undefined) {
      x = plus(x, times(size, shift[0]));
      y = plus(y, times(size, shift[1]));
      z = plus(z, times(size, shift[2]));
    }
  }
  return (direction: IAutoMovieVector3): number => {
    const dot: IAutoMovieBinary64Dyadic = plus(
      plus(times(x, direction.x), times(y, direction.y)),
      times(z, direction.z),
    );
    const negative: boolean = dot.significand < 0n;
    const magnitude: number = roundDyadicQuotient(
      negative
        ? { significand: -dot.significand, exponent: dot.exponent }
        : dot,
      size,
    );
    return negative ? -magnitude : magnitude;
  };
}
