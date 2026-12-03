import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionJoin,
  IAutoMovieSolidBlendChain,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector as Vector } from "./AutoMovieEngineSolidVector";

/** Raise a blend's interior without altering either incident owner. */
export namespace AutoMovieEngineSolidBlendGuide {
  /**
   * Read the lowest traced contact in the guide's direction and use the two
   * rails at that clock to scale the target. Apply the lift at the centre and
   * taper it to zero through second order at both rails.
   */
  export function raise(
    surface: IAutoMovieSolidSurface,
    blend: IAutoMovieSolidBlendChain.IBlend,
    guide: IAutoMovieConstructionJoin.IInteriorGuide,
  ): IAutoMovieSolidSurface | null {
    const direction: AutoMovieVector3Tuple | null = Vector.unit(
      guide.direction,
    );
    if (direction === null || blend.curve.length === 0) return null;
    let lowest: number = Infinity;
    let clock: number = 0;
    for (const [index, point] of blend.curve.entries()) {
      const height: number = Vector.dot(point, direction);
      if (height < lowest) {
        lowest = height;
        clock = (2 * Math.PI * index) / blend.curve.length;
      }
    }
    const span: number = blend.length;
    const chord: number = Vector.norm(
      Vector.sub(surface.jet(span, clock).p, surface.jet(0, clock).p),
    );
    const lift: number = chord * guide.chordShare;
    if (!Number.isFinite(lift) || lift <= 0) return null;
    const target: number = lowest + lift;
    const transition: number = lift / 5;

    const jet = (u: number, v: number): IAutoMovieSolidSurface.IJet => {
      const base: IAutoMovieSolidSurface.IJet = surface.jet(u, v);
      if (u <= 0 || u >= span) return base;
      const centre: IAutoMovieSolidSurface.IJet = surface.jet(span / 2, v);
      const deficit: number = target - Vector.dot(centre.p, direction);
      if (deficit <= 0) return base;
      const [rise, slope, curvature] = positive(deficit, transition);
      const v1: number = -Vector.dot(centre.v, direction);
      const v2: number = -Vector.dot(centre.vv, direction);
      const s: number = u / span;
      const q: number = s * (1 - s);
      const q1: number = 1 - 2 * s;
      const taper: number = 64 * q ** 3;
      const taper1: number = (192 * q * q * q1) / span;
      const taper2: number = (384 * q * (q1 * q1 - q)) / (span * span);
      const along: number = slope * v1;
      return {
        p: move(base.p, taper * rise),
        u: move(base.u, taper1 * rise),
        v: move(base.v, taper * along),
        uu: move(base.uu, taper2 * rise),
        uv: move(base.uv, taper1 * along),
        vv: move(base.vv, taper * (curvature * v1 * v1 + slope * v2)),
      };
    };
    const move = (
      point: AutoMovieVector3Tuple,
      amount: number,
    ): AutoMovieVector3Tuple =>
      Vector.add(point, Vector.scale(direction, amount));
    return { ...surface, jet, point: (u, v) => jet(u, v).p };
  }

  /** The positive deficit and its two derivatives through the soft onset. */
  function positive(deficit: number, width: number): [number, number, number] {
    if (deficit >= width) return [deficit, 1, 0];
    const t: number = deficit / width;
    const weight: number = t ** 3 * (10 - 15 * t + 6 * t * t);
    const first: number = 30 * t * t * (1 - t) ** 2;
    const second: number = 60 * t * (1 - t) * (1 - 2 * t);
    return [
      deficit * weight,
      weight + t * first,
      (2 * first + t * second) / width,
    ];
  }
}
