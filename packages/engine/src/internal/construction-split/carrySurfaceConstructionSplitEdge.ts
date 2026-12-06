import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import type { ConstructionSplitEdgeVec3 } from "./ConstructionSplitEdgeVec3";

export function carrySurfaceConstructionSplitEdge(
  strip: IAutoMovieSolidSurface,
  length: number,
  edge: (clock: number) => { p: ConstructionSplitEdgeVec3; d1: ConstructionSplitEdgeVec3; d2: ConstructionSplitEdgeVec3 },
  start?: (clock: number) => { p: ConstructionSplitEdgeVec3; d1: ConstructionSplitEdgeVec3; d2: ConstructionSplitEdgeVec3 },
): IAutoMovieSolidSurface {
  return {
    name: strip.name,
    orientation: strip.orientation,
    ...(strip.period === undefined ? {} : { period: strip.period }),
    ...(strip.domain === undefined ? {} : { domain: strip.domain }),
    jet: (u: number, c: number): IAutoMovieSolidSurface.IJet => {
      const base: IAutoMovieSolidSurface.IJet = strip.jet(u, c);
      const s: number = u / length;
      const V: number = s * s * s * (10 - 15 * s + 6 * s * s);
      const V1: number = (30 * s * s * (1 - s) * (1 - s)) / length;
      const V2: number = (60 * s * (1 - s) * (1 - 2 * s)) / (length * length);
      const zero: ConstructionSplitEdgeVec3 = [0, 0, 0];

      // Each edge's displacement onto its owner's curve; its weight vanishes with its first two derivatives at the other edge.
      let [D, D1, D2]: [ConstructionSplitEdgeVec3, ConstructionSplitEdgeVec3, ConstructionSplitEdgeVec3] = [zero, zero, zero];
      if (s !== 0) {
        const last: IAutoMovieSolidSurface.IJet = strip.jet(length, c);
        const E: { p: ConstructionSplitEdgeVec3; d1: ConstructionSplitEdgeVec3; d2: ConstructionSplitEdgeVec3 } = edge(c);
        [D, D1, D2] = [
          AutoMovieEngineSolidVector.sub(E.p, last.p),
          AutoMovieEngineSolidVector.sub(E.d1, last.v),
          AutoMovieEngineSolidVector.sub(E.d2, last.vv),
        ];
      }
      let [A, A1, A2]: [ConstructionSplitEdgeVec3, ConstructionSplitEdgeVec3, ConstructionSplitEdgeVec3] = [zero, zero, zero];
      if (start !== undefined && s !== 1) {
        const first: IAutoMovieSolidSurface.IJet = strip.jet(0, c);
        const E: { p: ConstructionSplitEdgeVec3; d1: ConstructionSplitEdgeVec3; d2: ConstructionSplitEdgeVec3 } = start(c);
        [A, A1, A2] = [
          AutoMovieEngineSolidVector.sub(E.p, first.p),
          AutoMovieEngineSolidVector.sub(E.d1, first.v),
          AutoMovieEngineSolidVector.sub(E.d2, first.vv),
        ];
      }
      return {
        p: AutoMovieEngineSolidVector.combine([
          [1, base.p],
          [V, D],
          [1 - V, A],
        ]),
        u: AutoMovieEngineSolidVector.combine([
          [1, base.u],
          [V1, D],
          [-V1, A],
        ]),
        v: AutoMovieEngineSolidVector.combine([
          [1, base.v],
          [V, D1],
          [1 - V, A1],
        ]),
        uu: AutoMovieEngineSolidVector.combine([
          [1, base.uu],
          [V2, D],
          [-V2, A],
        ]),
        uv: AutoMovieEngineSolidVector.combine([
          [1, base.uv],
          [V1, D1],
          [-V1, A1],
        ]),
        vv: AutoMovieEngineSolidVector.combine([
          [1, base.vv],
          [V, D2],
          [1 - V, A2],
        ]),
      };
    },
  };
}
