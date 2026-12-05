import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSplitSeam,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineSolidVector as V } from "../../geometry/AutoMovieEngineSolidVector";

/**
 * Carry the actual host skin across the fork in its chart, then change its
 * normal height by the seam's distance from that continuation. Express the
 * distance in the continued host's station so both bands read one physical
 * surface along the common seam. It and its first two derivatives vanish at the
 * fork after the seam's endpoint curvature has been matched.
 */
export function prepareSplitForkSkin(
  host: IAutoMovieSolidSurface,
  station: number,
  inward: 1 | -1,
  phases: Pair,
  seam: IAutoMovieConstructionSplitSeam.ISeam,
): {
  carry(
    surface: IAutoMovieSolidSurface,
    length: number,
    reverse: boolean,
  ): IAutoMovieSolidSurface;
} {
  // Limit the continuation to the junction. The rest of the band uses its
  // authored strip. Use the length of this seam to scale the window.
  const radius: number = seam.length / 32;
  const forks: IFork[] = phases.map((phase: number, i: number): IFork =>
    fork(host, station, inward, phase, seam, i === 0, radius),
  );
  return {
    carry(
      surface: IAutoMovieSolidSurface,
      length: number,
      reverse: boolean,
    ): IAutoMovieSolidSurface {
      const arc: Pair = reverse ? [phases[1], phases[0] + TURN] : phases;
      const limit: number = Math.min(1.65 * radius, length);
      const jet = (u: number, v: number): Jet => {
        const stock: Jet = surface.jet(u, v);
        if (!(u >= 0 && u < limit)) return stock;
        const curtain: Field = stationWindow(u, limit);
        for (const chart of forks) {
          const radial: Field = planeWindow(chart, stock, radius);
          if (radial[0] === 0) continue;
          const clock: number = v - TURN * Math.floor(v / TURN);
          const phase: number | undefined =
            u === 0 && clock <= Math.PI
              ? arc[0] + ((arc[1] - arc[0]) * clock) / Math.PI
              : undefined;
          const { station: s, distance: d }: IReading = chart.read(
            stock,
            phase,
          );
          const [h, h1, h2]: [number, number, number] = chart.seamDistance(
            s[0],
          );
          const lift: Field = multiply(multiply(radial, curtain), [
            d[0] - h,
            d[1] - h1 * s[1],
            d[2] - h1 * s[2],
            d[3] - h2 * s[1] * s[1] - h1 * s[3],
            d[4] - h2 * s[1] * s[2] - h1 * s[4],
            d[5] - h2 * s[2] * s[2] - h1 * s[5],
          ]);
          const move = (p: Vec, amount: number): Vec =>
            V.add(p, V.scale(chart.normal, amount));
          return {
            p: u === 0 ? stock.p : move(stock.p, lift[0]),
            u: move(stock.u, lift[1]),
            v: u === 0 ? stock.v : move(stock.v, lift[2]),
            uu: move(stock.uu, lift[3]),
            uv: move(stock.uv, lift[4]),
            vv: u === 0 ? stock.vv : move(stock.vv, lift[5]),
          };
        }
        return stock;
      };
      return {
        ...surface,
        jet,
        ...(surface.point === undefined
          ? {}
          : { point: (u: number, v: number): Vec => jet(u, v).p }),
      };
    },
  };
}
type Vec = AutoMovieVector3Tuple;
type Pair = [number, number];
type Jet = IAutoMovieSolidSurface.IJet;

type Field = [number, number, number, number, number, number];

interface IReading {
  station: Field;
  distance: Field;
}

interface IFork {
  origin: Vec;
  normal: Vec;
  plane: (value: Vec) => Pair;
  read: (value: Jet, exactPhase?: number) => IReading;
  seamDistance: (station: number) => [number, number, number];
}

const TURN: number = 2 * Math.PI;

function fork(
  host: IAutoMovieSolidSurface,
  station: number,
  inward: 1 | -1,
  phase: number,
  seam: IAutoMovieConstructionSplitSeam.ISeam,
  first: boolean,
  radius: number,
): IFork {
  const root: Jet = host.jet(station, phase);
  const normal: Vec =
    V.unit(V.cross(root.u, root.v)) ?? invalid("is singular at the edge");
  const x: Vec = V.unit(root.v) ?? invalid("has no tangent at the edge");
  const y: Vec = V.cross(normal, x);
  const plane = (p: Vec): Pair => [V.dot(x, p), V.dot(y, p)];

  function read(target: Jet, exactPhase?: number): IReading {
    let s: number = 0;
    let c: number = exactPhase ?? phase;
    let base: Jet = host.jet(station, c);
    if (exactPhase === undefined) {
      for (let i: number = 0; i < 20; ++i) {
        const offset: Vec = V.sub(target.p, base.p);
        const gap: number = Math.hypot(...plane(offset));
        if (gap <= 1e-10) break;
        const [ds, dc]: Pair = project(base, offset);
        let share: number = Math.min(
          1,
          (0.2 * radius) / Math.abs(ds),
          0.015 / Math.abs(dc),
        );
        for (let k: number = 0; k < 10; ++k) {
          const ns: number = s + share * ds;
          const nc: number = c + share * dc;
          const next: Jet = extend(host, station, inward, ns, nc);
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
        return invalid("does not cover the requested band point");
    }
    const U: Pair = project(base, target.u);
    const C: Pair = project(base, target.v);
    const advance = ([a, b]: Pair): Vec =>
      V.combine([
        [a, base.u],
        [b, base.v],
      ]);
    function second(direction: Vec, a: Pair, b: Pair): Pair {
      const bend: Vec = V.combine([
        [a[0] * b[0], base.uu],
        [a[0] * b[1] + a[1] * b[0], base.uv],
        [a[1] * b[1], base.vv],
      ]);
      const remain: Vec = V.sub(direction, bend);
      const q: Pair = project(base, remain);
      return [q[0], V.dot(normal, V.sub(advance(q), remain))];
    }
    const [suu, duu]: Pair = second(target.uu, U, U);
    const [suv, duv]: Pair = second(target.uv, U, C);
    const [svv, dvv]: Pair = second(target.vv, C, C);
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

  function project(base: Jet, value: Vec): Pair {
    const a: Pair = plane(base.u);
    const b: Pair = plane(base.v);
    return (
      V.solve2(a[0], b[0], a[1], b[1], plane(value)) ??
      invalid("turns away from its fork's tangent plane")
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
      const zero: Vec = [0, 0, 0];
      const { station: q, distance: h }: IReading = read({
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
    return invalid("does not meet the profiled seam at the projected station");
  }

  return { origin: root.p, normal, plane, read, seamDistance };
}

/** Hestenes reflection with two kept-side samples supplies the same 2-jet at station zero. */
function extend(
  host: IAutoMovieSolidSurface,
  station: number,
  inward: number,
  s: number,
  c: number,
): Jet {
  if (inward * s >= 0) return host.jet(station + s, c);
  const edge: Jet = host.jet(station, c);
  const a: Jet = host.jet(station - s, c);
  const b: Jet = host.jet(station - 2 * s, c);
  const sample = (key: keyof Jet, x: number, y: number, z: number): Vec =>
    V.combine([
      [x, edge[key]],
      [y, a[key]],
      [z, b[key]],
    ]);
  return {
    p: sample("p", 3, -3, 1),
    u: sample("u", 0, 3, -2),
    v: sample("v", 3, -3, 1),
    uu: sample("uu", 0, -3, 4),
    uv: sample("uv", 0, 3, -2),
    vv: sample("vv", 3, -3, 1),
  };
}

function planeWindow(chart: IFork, jet: Jet, radius: number): Field {
  const p: Pair = chart.plane(V.sub(jet.p, chart.origin));
  const square: number = dot(p, p);
  const [w, first, second]: [number, number, number] = window(
    square,
    (0.3 * radius) ** 2,
    radius * radius,
  );
  if (first === 0 && second === 0) return [w, 0, 0, 0, 0, 0];
  const u: Pair = chart.plane(jet.u);
  const v: Pair = chart.plane(jet.v);
  const du: number = 2 * dot(p, u);
  const dv: number = 2 * dot(p, v);
  return [
    w,
    first * du,
    first * dv,
    second * du * du + 2 * first * (dot(u, u) + dot(p, chart.plane(jet.uu))),
    second * du * dv + 2 * first * (dot(u, v) + dot(p, chart.plane(jet.uv))),
    second * dv * dv + 2 * first * (dot(v, v) + dot(p, chart.plane(jet.vv))),
  ];
}

function stationWindow(u: number, limit: number): Field {
  const [w, d, dd]: [number, number, number] = window(u, limit / 2, limit);
  return [w, d, 0, dd, 0, 0];
}

function window(
  x: number,
  inside: number,
  outside: number,
): [number, number, number] {
  if (x <= inside) return [1, 0, 0];
  if (x >= outside) return [0, 0, 0];
  const width: number = outside - inside;
  const t: number = (x - inside) / width;
  const r: number = 1 - t;
  return [
    r ** 3 * (1 + 3 * t + 6 * t * t),
    (-30 * t * t * r * r) / width,
    (-60 * t * r * (1 - 2 * t)) / (width * width),
  ];
}

function multiply(a: Field, b: Field): Field {
  return [
    a[0] * b[0],
    a[0] * b[1] + a[1] * b[0],
    a[0] * b[2] + a[2] * b[0],
    a[0] * b[3] + 2 * a[1] * b[1] + a[3] * b[0],
    a[0] * b[4] + a[1] * b[2] + a[2] * b[1] + a[4] * b[0],
    a[0] * b[5] + 2 * a[2] * b[2] + a[5] * b[0],
  ];
}

function dot(a: Pair, b: Pair): number {
  return a[0] * b[0] + a[1] * b[1];
}

function invalid(reason: string): never {
  throw new AutoMovieEngineLoftAdmissionError(
    "The split fork chart " + reason + ".",
  );
}
