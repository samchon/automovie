import type {
  IAutoMovieConstructionSplitSeam,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector as V } from "../../geometry/AutoMovieEngineSolidVector";
import type { IPrepareSplitForkSkinFork } from "./IPrepareSplitForkSkinFork";
import type { IPrepareSplitForkSkinReading } from "./IPrepareSplitForkSkinReading";
import type { PrepareSplitForkSkinJet } from "./PrepareSplitForkSkinJet";
import type { PrepareSplitForkSkinPair } from "./PrepareSplitForkSkinPair";
import type { PrepareSplitForkSkinVec } from "./PrepareSplitForkSkinVec";
import { prepareSplitForkSkinExtend } from "./prepareSplitForkSkinExtend";
import { prepareSplitForkSkinInvalid } from "./prepareSplitForkSkinInvalid";

export function prepareSplitForkSkinFork(
  host: IAutoMovieSolidSurface,
  station: number,
  inward: 1 | -1,
  phase: number,
  seam: IAutoMovieConstructionSplitSeam.ISeam,
  first: boolean,
  radius: number,
): IPrepareSplitForkSkinFork {
  const root: PrepareSplitForkSkinJet = host.jet(station, phase);
  const normal: PrepareSplitForkSkinVec =
    V.unit(V.cross(root.u, root.v)) ?? prepareSplitForkSkinInvalid("is singular at the edge");
  const x: PrepareSplitForkSkinVec = V.unit(root.v) ?? prepareSplitForkSkinInvalid("has no tangent at the edge");
  const y: PrepareSplitForkSkinVec = V.cross(normal, x);
  const plane = (p: PrepareSplitForkSkinVec): PrepareSplitForkSkinPair => [
    V.dot(x, p),
    V.dot(y, p),
  ];

  function read(target: PrepareSplitForkSkinJet, exactPhase?: number): IPrepareSplitForkSkinReading {
    let s: number = 0;
    let c: number = exactPhase ?? phase;
    let base: PrepareSplitForkSkinJet = host.jet(station, c);
    if (exactPhase === undefined) {
      for (let i: number = 0; i < 20; ++i) {
        const offset: PrepareSplitForkSkinVec = V.sub(target.p, base.p);
        const gap: number = Math.hypot(...plane(offset));
        if (gap <= 1e-10) break;
        const [ds, dc]: PrepareSplitForkSkinPair = project(base, offset);
        let share: number = Math.min(
          1,
          (0.2 * radius) / Math.abs(ds),
          0.015 / Math.abs(dc),
        );
        for (let k: number = 0; k < 10; ++k) {
          const ns: number = s + share * ds;
          const nc: number = c + share * dc;
          const next: PrepareSplitForkSkinJet = prepareSplitForkSkinExtend(
            host,
            station,
            inward,
            ns,
            nc,
          );
          if (Math.hypot(...plane(V.sub(target.p, next.p))) < gap) {
            s = ns;
            c = nc;
            base = next;
            break;
          }
          share /= 2;
        }
      }
      if (Math.hypot(...plane(V.sub(target.p, base.p))) > 1e-7)
        return prepareSplitForkSkinInvalid("does not cover the requested band point");
    }
    const U: PrepareSplitForkSkinPair = project(base, target.u);
    const C: PrepareSplitForkSkinPair = project(base, target.v);
    const advance = ([a, b]: PrepareSplitForkSkinPair): PrepareSplitForkSkinVec =>
      V.combine([
        [a, base.u],
        [b, base.v],
      ]);
    function second(direction: PrepareSplitForkSkinVec, a: PrepareSplitForkSkinPair, b: PrepareSplitForkSkinPair): PrepareSplitForkSkinPair {
      const bend: PrepareSplitForkSkinVec = V.combine([
        [a[0] * b[0], base.uu],
        [a[0] * b[1] + a[1] * b[0], base.uv],
        [a[1] * b[1], base.vv],
      ]);
      const remain: PrepareSplitForkSkinVec = V.sub(direction, bend);
      const q: PrepareSplitForkSkinPair = project(base, remain);
      return [q[0], V.dot(normal, V.sub(advance(q), remain))];
    }
    const [suu, duu]: PrepareSplitForkSkinPair = second(target.uu, U, U);
    const [suv, duv]: PrepareSplitForkSkinPair = second(target.uv, U, C);
    const [svv, dvv]: PrepareSplitForkSkinPair = second(target.vv, C, C);
    return {
      station: [s, U[0], C[0], suu, suv, svv],
      distance: [
        V.dot(normal, V.sub(base.p, target.p)),
        V.dot(normal, V.sub(advance(U), target.u)),
        V.dot(normal, V.sub(advance(C), target.v)),
        duu,
        duv,
        dvv,
      ],
    };
  }

  function project(base: PrepareSplitForkSkinJet, value: PrepareSplitForkSkinVec): PrepareSplitForkSkinPair {
    const a: PrepareSplitForkSkinPair = plane(base.u);
    const b: PrepareSplitForkSkinPair = plane(base.v);
    return (
      V.solve2(a[0], b[0], a[1], b[1], plane(value)) ??
      prepareSplitForkSkinInvalid("turns away from its fork's tangent plane")
    );
  }

  function seamDistance(s: number): [number, number, number] {
    if (inward * s >= -1e-10) return [0, 0, 0];
    const direction: number = first ? 1 : -1;
    let lo: number = 0;
    let hi: number = (2 * radius) / seam.length;
    let t: number = hi / 2;
    for (let i: number = 0; i < 24; ++i) {
      const point: IAutoMovieConstructionSplitSeam.IPoint = seam.at(
        first ? t : 1 - t,
      );
      const zero: PrepareSplitForkSkinVec = [0, 0, 0];
      const { station: q, distance: h }: IPrepareSplitForkSkinReading = read({
        p: point.point,
        u: zero,
        v: V.scale(point.tangent, direction * seam.length),
        uu: zero,
        uv: zero,
        vv: V.scale(point.bend, seam.length * seam.length),
      });
      const error: number = q[0] - s;
      if (Math.abs(error) <= 1e-9 && q[2] !== 0) {
        const first: number = h[2] / q[2];
        return [h[0], first, (h[5] - first * q[5]) / (q[2] * q[2])];
      }
      if (inward * error > 0) lo = t;
      else hi = t;
      const next: number = t - error / q[2];
      t = next > lo && next < hi ? next : (lo + hi) / 2;
    }
    return prepareSplitForkSkinInvalid(
      "does not meet the profiled seam at the projected station",
    );
  }

  return { origin: root.p, normal, plane, read, seamDistance };
}
