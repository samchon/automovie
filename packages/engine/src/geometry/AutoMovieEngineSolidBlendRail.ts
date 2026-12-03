import type {
  IAutoMovieConicFieldJet,
  IAutoMovieConstructionPortField,
  IAutoMovieSolidBlendChain,
  IAutoMovieSolidCycle,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineConicFieldJet } from "./AutoMovieEngineConicFieldJet";
import { AutoMovieEngineConstructionPortBand as PortBand } from "./AutoMovieEngineConstructionPortBand";
import { AutoMovieEngineConstructionPortField as Field } from "./AutoMovieEngineConstructionPortField";
import { AutoMovieEngineConstructionSplitEdge } from "./AutoMovieEngineConstructionSplitEdge";
import { AutoMovieEngineSolidCycle } from "./AutoMovieEngineSolidCycle";
import { AutoMovieEngineSolidVector as Vector } from "./AutoMovieEngineSolidVector";

/** Continue a single-face arclength merge from its actual boundary charts. */
export namespace AutoMovieEngineSolidBlendRail {
  /** A realized strip and the reciprocal chart readers of its two rails. */
  export interface ICarried {
    surface: IAutoMovieSolidSurface;
    start: ISeam;
    end: ISeam;
    /** Across-strip resolution needed by the co-normal repair. */
    minimumRows?: number;
  }

  /** The two directions of a seam, from the owner and from the strip. */
  export interface ISeam {
    owner: IAutoMovieSolidCycle.IExact;
    band: IAutoMovieSolidCycle.IExact;
  }

  /**
   * Evaluate both registered curves on their owning surfaces. Where the kept
   * chart has room for a continuation, carry the owner's complete two-jet
   * across the seam. The middle of the strip retains its original ribbons. A
   * rail across multiple faces continues to use the atlas clipping path.
   */
  export function carry(
    strip: IAutoMovieSolidSurface,
    blend: IAutoMovieSolidBlendChain.IBlend,
    host: readonly IAutoMovieSolidSurface[],
    part: IAutoMovieSolidSurface,
  ): ICarried | null {
    const faces: readonly number[] | undefined = blend.host.faces;
    if (faces === undefined || faces.length === 0) return null;
    const first: number = faces[0]!;
    if (!faces.every((face: number): boolean => face === first)) return null;
    const parent: IAutoMovieSolidSurface = host[first]!;
    const from = chart(blend.host.chart, parent.period);
    const to = chart(blend.part.chart, part.period);
    if (
      parent.period === undefined ||
      part.period === undefined ||
      !inside(parent, from.u.bounds) ||
      !inside(part, to.u.bounds)
    )
      return null;

    const length: number = blend.length;
    const carried: IAutoMovieSolidSurface =
      AutoMovieEngineConstructionSplitEdge.carrySurface(
        strip,
        length,
        (c) => on(part, to.at(c)),
        (c) => on(parent, from.at(c)),
      );
    const firstJets: IAutoMovieSolidSurface.IJet[] = [];
    const lastJets: IAutoMovieSolidSurface.IJet[] = [];
    const widths: number[] = [];
    for (const [k, p] of blend.host.chart.entries()) {
      const a: IAutoMovieSolidSurface.IJet = parent.jet(...p);
      const b: IAutoMovieSolidSurface.IJet = part.jet(...blend.part.chart[k]!);
      firstJets.push(a);
      lastJets.push(b);
      widths.push(Vector.norm(Vector.sub(a.p, b.p)));
    }
    const left = direction(blend.across, firstJets, widths);
    const right = direction(blend.partAcross, lastJets, widths);
    const count: number = blend.part.chart.length;
    const startSign: number = -strip.orientation * parent.orientation;
    const endSign: number = strip.orientation * part.orientation;
    const startRegular: boolean =
      left === null || transverse(from, left, startSign, count);
    const endRegular: boolean =
      right === null || transverse(to, right, endSign, count);
    const folded: boolean = !startRegular || !endRegular;
    const repaired: IAutoMovieSolidSurface | null = folded
      ? repair(
          strip,
          length,
          parent,
          part,
          from,
          to,
          widths,
          startSign,
          endSign,
        )
      : null;
    const a: IRibbon | null =
      left === null || !startRegular || repaired !== null
        ? null
        : ribbon(parent, from, left, EDGE_SHARE);
    const b: IRibbon | null =
      right === null || !endRegular || repaired !== null
        ? null
        : ribbon(part, to, right, EDGE_SHARE);
    return {
      surface:
        repaired ??
        (a === null && b === null
          ? carried
          : {
              ...carried,
              jet: (u: number, c: number): IAutoMovieSolidSurface.IJet => {
                const s: number = u / length;
                if (s >= 0 && s < EDGE_SHARE && a !== null)
                  return splice(carried, a, u, c, s, 1, length);
                if (s <= 1 && s > 1 - EDGE_SHARE && b !== null)
                  return splice(carried, b, u, c, 1 - s, -1, length);
                return carried.jet(u, c);
              },
            }),
      start: seam(from, parent.period, 0, count),
      end: seam(to, part.period, length, count),
      ...(repaired === null ? {} : { minimumRows: REPAIR_ROWS }),
    };
  }

  /** The chart curve and its linear phase advance in the band's clock. */
  function chart(points: readonly V2[], period: number | undefined): IChart {
    const u = Field.periodic(points.map(([station]) => station));
    const unwrapped: number[] = [points[0]![1]];
    for (const [, phase] of points.slice(1))
      unwrapped.push(
        AutoMovieEngineSolidCycle.shift(phase, unwrapped.at(-1)!, period),
      );
    const frequency: number =
      period === undefined
        ? 0
        : (period * Math.round((unwrapped.at(-1)! - unwrapped[0]!) / period)) /
          TURN;
    const v = Field.periodic(
      unwrapped.map(
        (phase, k) => phase - (frequency * TURN * k) / points.length,
      ),
    );
    return {
      u,
      at: (c: number): ICurve => {
        const [s, s1, s2] = u.at(c);
        const [p, p1, p2] = v.at(c);
        return {
          p: [s, p + frequency * c],
          d1: [s1, p1 + frequency],
          d2: [s2, p2],
        };
      },
      jerk: (c: number): V2 => {
        const step: number = TURN / points.length;
        const index: number = interval(c, points.length);
        const from: number = step * (index + 0.25);
        const to: number = step * (index + 0.75);
        // The second derivative is linear in each periodic cubic interval.
        return [
          (2 * (u.at(to)[2] - u.at(from)[2])) / step,
          (2 * (v.at(to)[2] - v.at(from)[2])) / step,
        ];
      },
    };
  }

  /** The traced transverse field scaled by the local chord between the rails. */
  function direction(
    across: readonly V2[],
    jets: readonly IAutoMovieSolidSurface.IJet[],
    widths: readonly number[],
  ): IAcross | null {
    const scale: number[] = across.map(([u, v], k) => {
      const j = jets[k]!;
      return (
        widths[k]! /
        Vector.norm(
          Vector.combine([
            [u, j.u],
            [v, j.v],
          ]),
        )
      );
    });
    if (!scale.every((x) => Number.isFinite(x) && x > 0)) return null;
    const field: IChart = chart(
      across.map(([u, v], k) => [u * scale[k]!, v * scale[k]!]),
      undefined,
    );
    return { at: field.at, bounds: field.u.bounds };
  }

  /** Sweep each direction into the owner's kept chart within its domain. */
  function ribbon(
    surface: IAutoMovieSolidSurface,
    edge: IChart,
    into: IAcross,
    reach: number,
  ): IRibbon | null {
    const [low, high] = into.bounds;
    // Every reflection node lies between 0 and 1.
    if (
      !inside(surface, [
        edge.u.bounds[0] + reach * Math.min(0, low),
        edge.u.bounds[1] + reach * Math.max(0, high),
      ])
    )
      return null;
    return (s, c) =>
      PortBand.extendKeptSide(surface, edge.at(c), into.at(c), s);
  }

  /** An offset direction may reverse across the offset rail it produced. */
  function transverse(
    rail: IChart,
    into: IAcross,
    sign: number,
    count: number,
  ): boolean {
    for (let i: number = 0; i < 4 * count; ++i) {
      const clock: number = (TURN * i) / (4 * count);
      const [a, b]: V2 = rail.at(clock).d1;
      const [x, y]: V2 = into.at(clock).p;
      if (!(sign * (x * b - y * a) > 0)) return false;
    }
    return true;
  }

  /** Co-normal to the registered rail, pointing onto the kept side. */
  function square(
    owner: IAutoMovieSolidSurface,
    rail: IChart,
    widths: readonly number[],
    sign: number,
  ): IAcross | null {
    if (!widths.every((width: number): boolean => width > 0)) return null;
    const chord = Field.periodic(widths.map(Math.log));
    const controls: [number, number, number][] = [];
    const count: number = widths.length;
    const step: number = TURN / count;
    let maximum: number = 0;
    let maximumTrace: number = 0;
    let minimumEigenvalue: number = Infinity;
    for (let i: number = 0; i < count; ++i) {
      const jet = owner.jet(...rail.at(i * step).p);
      const area = Vector.cross(jet.u, jet.v);
      const determinant: number = Vector.dot(area, area);
      if (!(determinant > 0)) return null;
      const a: number = Vector.dot(jet.v, jet.v) / determinant;
      const b: number = -Vector.dot(jet.u, jet.v) / determinant;
      const d: number = Vector.dot(jet.u, jet.u) / determinant;
      controls.push([a, b, d]);
      maximum = Math.max(maximum, a);
      maximumTrace = Math.max(maximumTrace, a + d);
      minimumEigenvalue = Math.min(
        minimumEigenvalue,
        1 / (determinant * (a + d)),
      );
    }
    const tangent = roundedTangent(
      rail,
      count,
      Math.sqrt(maximumTrace / minimumEigenvalue),
    );
    if (tangent === null) return null;
    const bound: number =
      REPAIR_REACH * Math.exp(chord.bounds[1]) * Math.sqrt(maximum);
    const { add, constant, divide, exp, multiply, sqrt } =
      AutoMovieEngineConicFieldJet.AD;
    return {
      bounds: [-bound, bound],
      at: (c: number): ICurve => {
        const index: number = interval(c, count);
        const clock: number = (c / TURN - Math.floor(c / TURN)) * count;
        const [w, w1, w2] = weight(clock - index);
        const metric = (i: number): Scalar => {
          const from: number = controls[index]![i]!;
          const delta: number = controls[(index + 1) % count]![i]! - from;
          return phase(
            from + w * delta,
            (w1 * delta) / step,
            (w2 * delta) / (step * step),
          );
        };
        const a: Scalar = metric(0);
        const b: Scalar = metric(1);
        const d: Scalar = metric(2);
        const edge = tangent(c);
        const x: Scalar = phase(edge.p[1], edge.d1[1], edge.d2[1]);
        const y: Scalar = phase(-edge.p[0], -edge.d1[0], -edge.d2[0]);
        // The inverse metric stays positive definite. The rounded tangent's
        // error bound keeps this co-normal on the same side of the rail.
        const px: Scalar = add(multiply(a, x), multiply(b, y));
        const py: Scalar = add(multiply(b, x), multiply(d, y));
        const length: Scalar = sqrt(add(multiply(x, px), multiply(y, py)));
        const width: Scalar = exp(phase(...chord.at(c)));
        const scale: Scalar = divide(
          multiply(constant(sign * REPAIR_REACH), width),
          length,
        );
        const u: Scalar = multiply(scale, px);
        const v: Scalar = multiply(scale, py);
        return { p: [u[0], v[0]], d1: [u[2], v[2]], d2: [u[5], v[5]] };
      },
    };
  }

  /**
   * The tangent of a periodic cubic rail is a piecewise quadratic. Round its
   * jump in second derivative over disjoint intervals about the knots. The
   * value at each knot stays exact, so the registered sampling grid is held.
   */
  function roundedTangent(
    rail: IChart,
    count: number,
    condition: number,
  ): ((c: number) => ICurve) | null {
    const step: number = TURN / count;
    const spans: ITangentSpan[] = [];
    for (let i: number = 0; i < count; ++i) {
      const c: number = i * step;
      const knot: ICurve = rail.at(c);
      const before: V2 = rail.jerk(c - step / 2);
      const after: V2 = rail.jerk(c + step / 2);
      const jump: V2 = [after[0] - before[0], after[1] - before[1]];
      const speed: number = Math.hypot(...knot.d1);
      if (!(speed > 0)) return null;
      const limit: number = step / 4;
      const slope: number =
        Math.hypot(...knot.d2) +
        (limit / 2) * Math.max(Math.hypot(...before), Math.hypot(...after));
      // The first bound leaves at least 3/4 of the knot speed through the
      // rounded interval. The second limits the perturbation to 1/8 of that
      // knot speed in the inverse metric, where a positive product with the
      // exact tangent guarantees the kept-side determinant.
      const width: number = Math.min(
        limit,
        speed / (4 * slope),
        Math.sqrt(speed / (16 * condition * Math.hypot(...jump))),
      );
      spans.push({ knot, before, jump, width });
    }
    return (c: number): ICurve => {
      const index: number = Math.round(c / step);
      const delta: number = c - index * step;
      const { knot, before, jump, width } =
        spans[((index % count) + count) % count]!;
      if (Math.abs(delta) >= width) {
        const edge: ICurve = rail.at(c);
        return { p: edge.d1, d1: edge.d2, d2: rail.jerk(c) };
      }
      const t: number = (delta / width + 1) / 2;
      // Replace the positive part of delta squared by its endpoint-jet
      // quintic. It agrees with the two quadratics to second order at the
      // ends and vanishes at the central knot.
      const value: number = width ** 2 * t ** 3 * (-2 + t * (5 - 2 * t));
      const first: number = (width / 2) * t ** 2 * (-6 + t * (20 - 10 * t));
      const second: number = (t / 4) * (-12 + t * (60 - 40 * t));
      return {
        p: [0, 1].map(
          (k) =>
            knot.d1[k]! +
            delta * knot.d2[k]! +
            (delta ** 2 * before[k]! + value * jump[k]!) / 2,
        ) as V2,
        d1: [0, 1].map(
          (k) => knot.d2[k]! + delta * before[k]! + (first * jump[k]!) / 2,
        ) as V2,
        d2: [0, 1].map((k) => before[k]! + (second * jump[k]!) / 2) as V2,
      };
    };
  }

  /**
   * A reversed transverse jet cannot be patched locally into the old strip.
   * Blend shorter co-normal continuations from both rails across the full
   * span.
   */
  function repair(
    strip: IAutoMovieSolidSurface,
    span: number,
    parent: IAutoMovieSolidSurface,
    part: IAutoMovieSolidSurface,
    from: IChart,
    to: IChart,
    widths: readonly number[],
    startSign: number,
    endSign: number,
  ): IAutoMovieSolidSurface | null {
    const across = square(parent, from, widths, startSign);
    const beyond = square(part, to, widths, endSign);
    if (across === null || beyond === null) return null;
    // Hestenes' cross parameter reaches 0.4 at the other side of the strip.
    const left: IRibbon | null = ribbon(parent, from, across, 0.4);
    const right: IRibbon | null = ribbon(part, to, beyond, 0.4);
    if (left === null || right === null) return null;
    const jet = (u: number, c: number): IAutoMovieSolidSurface.IJet => {
      const s: number = u / span;
      if (s < 0 || s > 1) return strip.jet(u, c);
      const a = left(s, c);
      const b = right(1 - s, c);
      const [w, d1, d2] = weight(s);
      const d: number = d1 / span;
      const dd: number = d2 / (span * span);
      const dx = Vector.sub(b.p, a.p);
      return {
        p: Vector.combine([
          [1 - w, a.p],
          [w, b.p],
        ]),
        u: Vector.combine([
          [(1 - w) / span, a.s],
          [-w / span, b.s],
          [d, dx],
        ]),
        v: Vector.combine([
          [1 - w, a.v],
          [w, b.v],
        ]),
        uu: Vector.combine([
          [(1 - w) / (span * span), a.ss],
          [w / (span * span), b.ss],
          [(-2 * d) / span, Vector.add(a.s, b.s)],
          [dd, dx],
        ]),
        uv: Vector.combine([
          [(1 - w) / span, a.sv],
          [-w / span, b.sv],
          [d, Vector.sub(b.v, a.v)],
        ]),
        vv: Vector.combine([
          [1 - w, a.vv],
          [w, b.vv],
        ]),
      };
    };
    return { ...strip, jet, point: (u, v) => jet(u, v).p };
  }

  /** Blend the kept-side continuation into the strip before its middle. */
  function splice(
    strip: IAutoMovieSolidSurface,
    continuation: IRibbon,
    u: number,
    c: number,
    s: number,
    sign: 1 | -1,
    length: number,
  ): IAutoMovieSolidSurface.IJet {
    const a = strip.jet(u, c);
    const b = continuation(s, c);
    const slope: number = sign / length;
    const t: number = s / EDGE_SHARE;
    const ds: number = slope / EDGE_SHARE;
    const [w0, d1, d2] = weight(t);
    const w: number = 1 - w0;
    const w1: number = -d1 * ds;
    const w2: number = -d2 * ds * ds;
    const d = Vector.sub(b.p, a.p);
    const dx = Vector.sub(Vector.scale(b.s, slope), a.u);
    const dc = Vector.sub(b.v, a.v);
    return {
      p: Vector.combine([
        [1, a.p],
        [w, d],
      ]),
      u: Vector.combine([
        [1, a.u],
        [w, dx],
        [w1, d],
      ]),
      v: Vector.combine([
        [1, a.v],
        [w, dc],
      ]),
      uu: Vector.combine([
        [1 - w, a.uu],
        [w * slope * slope, b.ss],
        [2 * w1, dx],
        [w2, d],
      ]),
      uv: Vector.combine([
        [1 - w, a.uv],
        [w * slope, b.sv],
        [w1, dc],
      ]),
      vv: Vector.combine([
        [1 - w, a.vv],
        [w, b.vv],
      ]),
    };
  }

  function weight(t: number): [number, number, number] {
    return [
      t ** 3 * (10 - 15 * t + 6 * t * t),
      30 * t * t * (1 - t) ** 2,
      60 * t * (1 - t) * (1 - 2 * t),
    ];
  }

  function interval(c: number, count: number): number {
    const turns: number = c / TURN;
    return Math.min(count - 1, Math.floor((turns - Math.floor(turns)) * count));
  }

  function phase(value: number, first: number, second: number): Scalar {
    return [value, 0, first, 0, 0, second];
  }
  /**
   * Both faces enter their neighbour at the same registered clock. The owner's
   * foot uses the original registered columns even after a later cut has
   * subdivided one of its cycle segments.
   */
  function seam(
    rail: IChart,
    period: number,
    station: number,
    count: number,
  ): ISeam {
    const step: number = TURN / count;
    const columns: V2[] = Array.from(
      { length: count },
      (_, k) => rail.at(step * k).p,
    );
    return {
      band: { count, across: (_, c) => rail.at(c).p },
      owner: {
        count,
        across: (u, v) => {
          const foot = AutoMovieEngineSolidCycle.foot(
            { chart: columns },
            u,
            v,
            period,
          );
          return [station, step * (foot.segment + foot.share)];
        },
      },
    };
  }

  function inside(
    surface: IAutoMovieSolidSurface,
    [low, high]: [number, number],
  ): boolean {
    return (
      surface.domain === undefined ||
      (low >= surface.domain[0] && high <= surface.domain[1])
    );
  }

  /** Compose the owner's two-jet with the boundary's chart curve. */
  function on(surface: IAutoMovieSolidSurface, curve: ICurve) {
    const j = surface.jet(...curve.p);
    const [du, dv] = curve.d1;
    const [ddu, ddv] = curve.d2;
    return {
      p: j.p,
      d1: Vector.combine([
        [du, j.u],
        [dv, j.v],
      ]),
      d2: Vector.combine([
        [du * du, j.uu],
        [2 * du * dv, j.uv],
        [dv * dv, j.vv],
        [ddu, j.u],
        [ddv, j.v],
      ]),
    };
  }
}

const TURN: number = 2 * Math.PI;
const EDGE_SHARE: number = 0.15;
/** Chord share for the co-normal continuation at a reversed rail. */
const REPAIR_REACH: number = 0.45;
/** Resolve the narrow turn between a repaired ribbon and the adjacent skin. */
const REPAIR_ROWS: number = 48;
type IRibbon = (
  s: number,
  c: number,
) => ReturnType<typeof PortBand.extendKeptSide>;
type Scalar = IAutoMovieConicFieldJet.IJet;
type V2 = [number, number];
interface IChart {
  at(c: number): ICurve;
  jerk(c: number): V2;
  u: IAutoMovieConstructionPortField.IField;
}
interface IAcross {
  at(c: number): ICurve;
  bounds: V2;
}
interface ICurve {
  p: V2;
  d1: V2;
  d2: V2;
}
interface ITangentSpan {
  knot: ICurve;
  before: V2;
  jump: V2;
  width: number;
}
