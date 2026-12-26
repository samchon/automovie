import type { IAutoMovieLoftChain } from "../../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSurfaceJet } from "../../../../geometry/loft/IAutoMovieLoftSurfaceJet";
import type { IAutoMovieViewLoft } from "../../../../geometry/loft/IAutoMovieViewLoft";
import type { IAutoMovieViewPart } from "../../../../geometry/loft/IAutoMovieViewPart";
import { AutoMovieGeometryViewLoft } from "../../../../geometry/loft/AutoMovieGeometryViewLoft";
import { AutoMovieGeometryViewAxis } from "../../../../geometry/surface/AutoMovieGeometryViewAxis";

/** Independently authored polynomial circles in a signed physical station chart. */
export namespace ConstructionNativeContinuation {
  /**
   * Author r(y)=scale*(3+y/scale+(y/scale)^2), with y=offset+direction*s. Exact
   * normalized scalar endpoint2 and a straight original axis determine the
   * entire source before lofting. Different orders/samples change output
   * density only. The caller owns the returned input and its immutable axis.
   */
  export function source(
    name: string,
    order: number,
    samples: number,
    offset: number = 0,
    direction: 1 | -1 = 1,
    scale: number = 1,
  ): IAutoMovieViewPart {
    function outline(sign: 1 | -1): IAutoMovieViewPart.IOutline {
      return {
        knots: [0, 1].map((t: number): IAutoMovieViewPart.IKnot => {
          const y: number = offset / scale + direction * t;
          return {
            site: `original ${t}`,
            station: scale * t,
            value: sign * scale * (3 + y + y * y),
            jet: {
              first: sign * scale * direction * (1 + 2 * y),
              second: sign * scale * 2,
            },
          };
        }),
      };
    }
    const shoulder: IAutoMovieViewPart.IOutline = {
      knots: [0, scale].map(
        (station: number): IAutoMovieViewPart.IKnot => ({
          site: `shoulder ${station}`,
          station,
          value: Math.SQRT2 - 1,
        }),
      ),
    };
    return {
      name,
      axis: AutoMovieGeometryViewAxis.straight(
        [0, offset, 0],
        [1, 0, 0],
        [0, 0, direction],
      ),
      stations: [0, scale / 2, scale],
      front: { positive: outline(1), negative: outline(-1) },
      side: { positive: outline(1), negative: outline(-1) },
      fullness: { kind: "shoulder", shoulder },
      order,
      samples,
    };
  }

  /**
   * Preserve all actual loft diagnostics rather than inventing fixture
   * geometry.
   */
  export function chain(source: IAutoMovieViewPart): IAutoMovieLoftChain {
    const result: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(source);
    if (
      result.chain === null ||
      result.surface === null ||
      result.diagnostics.length !== 0
    )
      throw new Error(JSON.stringify(result.diagnostics));
    return result.chain;
  }

  /** Polynomial-circle world2 from independent elementary differentiation. */
  export function oracle(
    y: number,
    phi: number,
    scale: number,
  ): IAutoMovieLoftSurfaceJet {
    const q: number = y / scale;
    const r: number = scale * (3 + q + q * q);
    const first: number = 1 + 2 * q;
    const second: number = 2 / scale;
    const c: number = Math.cos(phi);
    const s: number = Math.sin(phi);
    return {
      p: [r * c, y, r * s],
      s: [first * c, 1, first * s],
      t: [-r * s, 0, r * c],
      ss: [second * c, 0, second * s],
      st: [-first * s, 0, first * c],
      tt: [-r * c, 0, -r * s],
    };
  }
}
