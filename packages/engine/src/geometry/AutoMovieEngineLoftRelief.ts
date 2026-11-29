import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "./AutoMovieEngineLoftAdmissionError";

/**
 * Evaluation of a relief's height field over its window.
 *
 * The window maps to the knot range of a clamped-free uniform cubic B-spline in
 * each direction: with `n` control points the parameter runs over `[0, n - 3]`
 * and control point `i` shapes the spans `i - 3 .. i`. The three outer rings of
 * control points being zero, the height and its first and second derivatives
 * vanish at and beyond the window's edge.
 */
export namespace AutoMovieEngineLoftRelief {
  /**
   * Height of the relief at a base station and phase, with its derivatives
   * along station and phase.
   *
   * @param relief Relief to evaluate.
   * @param s Base station, mm.
   * @param t Base phase, radians, any real value.
   * @returns `[d, dd/ds, dd/dt]` in mm, mm per mm and mm per radian; zero
   *   outside the window.
   */
  export function height(
    relief: IAutoMovieLoftRelief,
    s: number,
    t: number,
  ): [number, number, number] {
    if (relief.shift !== undefined) {
      const j: number[] = jet(relief, s, t);
      return [j[0]!, j[1]!, j[2]!];
    }
    const s0: number = relief.stations.start;
    const s1: number = relief.stations.end;
    const span: number = width(relief);
    const offset: number = wrap(t - relief.phases.start);
    if (s <= s0 || s >= s1 || offset >= span) return [0, 0, 0];
    const u: number = ((s - s0) / (s1 - s0)) * (relief.rows - 3);
    const v: number = (offset / span) * (relief.columns - 3);
    const [iu, wu, du] = basis(u, relief.rows);
    const [iv, wv, dv] = basis(v, relief.columns);
    let d: number = 0;
    let ds: number = 0;
    let dt: number = 0;
    for (let a: number = 0; a < 4; a++)
      for (let b: number = 0; b < 4; b++) {
        const h: number = relief.heights[(iu + a) * relief.columns + iv + b]!;
        d += wu[a]! * wv[b]! * h;
        ds += du[a]! * wv[b]! * h;
        dt += wu[a]! * dv[b]! * h;
      }
    return [
      d,
      (ds * (relief.rows - 3)) / (s1 - s0),
      (dt * (relief.columns - 3)) / span,
    ];
  }

  /**
   * Height with its first and second derivatives along station and phase, the
   * lips' station map applied.
   *
   * With the map `D`, the height is `d(s + D(s, t), t)`, so by the chain rule,
   * `sigma = s + D` and `d_1`, `d_2` the field's partials in its station and
   * phase:
   *
   * ```text
   * h_s  = d_1 (1 + D_s)
   * h_t  = d_1 D_t + d_2
   * h_ss = d_11 (1 + D_s)^2 + d_1 D_ss
   * h_st = d_11 (1 + D_s) D_t + d_12 (1 + D_s) + d_1 D_st
   * h_tt = d_11 D_t^2 + 2 d_12 D_t + d_22 + d_1 D_tt
   * ```
   *
   * @returns `[h, h_s, h_t, h_ss, h_st, h_tt]`; zero outside the window.
   */
  export function jet(
    relief: IAutoMovieLoftRelief,
    s: number,
    t: number,
  ): number[] {
    const D: number[] =
      relief.shift === undefined
        ? [0, 0, 0, 0, 0, 0]
        : field(relief, relief.shift, s, t);
    const d: number[] = field(relief, relief.heights, s + D[0]!, t);
    const a: number = 1 + D[1]!;
    return [
      d[0]!,
      d[1]! * a,
      d[1]! * D[2]! + d[2]!,
      d[3]! * a * a + d[1]! * D[3]!,
      d[3]! * a * D[2]! + d[4]! * a + d[1]! * D[4]!,
      d[3]! * D[2]! * D[2]! + 2 * d[4]! * D[2]! + d[5]! + d[1]! * D[5]!,
    ];
  }

  /**
   * The world direction the relief's height moves a base point along at a
   * phase, with its first and second derivatives in phase.
   *
   * A fixed axis is its own direction with zero derivatives. With `turn`, the
   * direction is `e(t) = cos(t - c) axis + sin(t - c) turn` about the window's
   * middle phase `c`, so `e' = -sin(t - c) axis + cos(t - c) turn` and `e'' =
   * -e`. It does not depend on the station.
   *
   * @param relief Relief whose direction is read.
   * @param t Base phase, radians, any real value.
   * @returns `[e, e_t, e_tt]`, each a world vector.
   */
  export function direction(
    relief: IAutoMovieLoftRelief,
    t: number,
  ): [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
    const a: AutoMovieVector3Tuple = relief.axis;
    if (relief.turn === undefined) return [a, [0, 0, 0], [0, 0, 0]];
    const b: AutoMovieVector3Tuple = relief.turn;
    const x: number = t - (relief.phases.start + width(relief) / 2);
    const c: number = Math.cos(x);
    const s: number = Math.sin(x);
    const e: AutoMovieVector3Tuple = [
      c * a[0] + s * b[0],
      c * a[1] + s * b[1],
      c * a[2] + s * b[2],
    ];
    return [
      e,
      [c * b[0] - s * a[0], c * b[1] - s * a[1], c * b[2] - s * a[2]],
      [-e[0], -e[1], -e[2]],
    ];
  }

  /**
   * The unit direction a relief's height moves its base point along at a
   * chart point: its direction field's (`bearing`) where it declares one, else
   * `direction`'s.
   *
   * @param relief Relief whose direction is read.
   * @param s Base station, mm.
   * @param t Base phase, radians, any real value.
   * @returns The world direction.
   */
  export function along(
    relief: IAutoMovieLoftRelief,
    s: number,
    t: number,
  ): AutoMovieVector3Tuple {
    return relief.bearing === undefined
      ? direction(relief, t)[0]
      : bearing(relief, s, t)[0]!;
  }

  /**
   * The direction of a relief that declares a direction field
   * (`IAutoMovieLoftRelief.bearing`), with its first and second derivatives in
   * station and phase.
   *
   * With `a = axis`, `b = turn`, `c = a x b`, `g = cos(phi) a + sin(phi) b`
   * and `g' = -sin(phi) a + cos(phi) b`, the direction is `e = cos(psi) g +
   * sin(psi) c`, so for `x`, `y` either of station and phase
   *
   * ```text
   * e_x  = -sin(psi) psi_x g + cos(psi) phi_x g' + cos(psi) psi_x c
   * e_xy = (-cos(psi) (psi_x psi_y + phi_x phi_y) - sin(psi) psi_xy) g
   *      + (cos(psi) phi_xy - sin(psi) (psi_x phi_y + psi_y phi_x)) g'
   *      + (cos(psi) psi_xy - sin(psi) psi_x psi_y) c
   * ```
   *
   * each angle's partials from its own net, so the skin's jet keeps its exact
   * second order. The base's own normal is not the field: the walls are C2
   * across their layers (`AutoMovieEngineStationHermite`'s quintic) and only C1
   * in phase at a conic chain's joins (`AutoMovieEngineLoftSectionNative`), so
   * the normal's second derivatives, which a height along it puts into the
   * skin's, do not exist there, and the skin would crease at every layer.
   *
   * @param relief Relief whose direction is read; it declares `bearing` and
   *   `turn`.
   * @param s Base station, mm.
   * @param t Base phase, radians, any real value.
   * @returns `[e, e_s, e_t, e_ss, e_st, e_tt]`, world vectors per mm and per
   *   radian.
   * @throws AutoMovieEngineLoftAdmissionError when the relief has no `turn` or
   *   a net of another size than its heights.
   */
  export function bearing(
    relief: IAutoMovieLoftRelief,
    s: number,
    t: number,
  ): AutoMovieVector3Tuple[] {
    const declared: IAutoMovieLoftRelief.IBearing | undefined = relief.bearing;
    const b: AutoMovieVector3Tuple | undefined = relief.turn;
    const size: number = relief.rows * relief.columns;
    if (declared === undefined || b === undefined)
      throw new AutoMovieEngineLoftAdmissionError(
        `relief ${relief.name}: a direction field needs its turn direction`,
      );
    if (
      declared.turn.length !== size ||
      (declared.tilt !== undefined && declared.tilt.length !== size)
    )
      throw new AutoMovieEngineLoftAdmissionError(
        `relief ${relief.name}: a direction field's nets hold ${size} values each`,
      );
    const a: AutoMovieVector3Tuple = relief.axis;
    const c: AutoMovieVector3Tuple = [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    // Read inside the window as the heights are; outside it the height is zero and the direction unread.
    const phi: number[] = field(relief, declared.turn, s, t);
    const psi: number[] =
      declared.tilt === undefined
        ? [0, 0, 0, 0, 0, 0]
        : field(relief, declared.tilt, s, t);
    const [cf, sf, cp, sp] = [
      Math.cos(phi[0]!),
      Math.sin(phi[0]!),
      Math.cos(psi[0]!),
      Math.sin(psi[0]!),
    ];
    const g: AutoMovieVector3Tuple = combine([cf, a], [sf, b]);
    const h: AutoMovieVector3Tuple = combine([-sf, a], [cf, b]);
    // Partials in order: station 1, phase 2; second partials ss 3, st 4, tt 5.
    const first = (x: number): AutoMovieVector3Tuple =>
      combine([-sp * psi[x]!, g], [cp * phi[x]!, h], [cp * psi[x]!, c]);
    const second = (x: number, y: number, xy: number): AutoMovieVector3Tuple =>
      combine(
        [-cp * (psi[x]! * psi[y]! + phi[x]! * phi[y]!) - sp * psi[xy]!, g],
        [cp * phi[xy]! - sp * (psi[x]! * phi[y]! + psi[y]! * phi[x]!), h],
        [cp * psi[xy]! - sp * psi[x]! * psi[y]!, c],
      );
    return [
      combine([cp, g], [sp, c]),
      first(1),
      first(2),
      second(1, 1, 3),
      second(1, 2, 4),
      second(2, 2, 5),
    ];
  }

  /**
   * Phase width of a finite window, radians, in `(0, 2 pi]`; equal endpoints
   * mean one turn.
   */
  export function width(relief: IAutoMovieLoftRelief): number {
    const w: number = wrap(relief.phases.end - relief.phases.start);
    return w === 0 ? 2 * Math.PI : w;
  }

  /*
   * A tensor-product net over the window with its partials up to second order
   * in station and phase, `[f, f_s, f_t, f_ss, f_st, f_tt]`, zero outside the
   * window.
   */
  function field(
    relief: IAutoMovieLoftRelief,
    net: readonly number[],
    s: number,
    t: number,
  ): number[] {
    const s0: number = relief.stations.start;
    const s1: number = relief.stations.end;
    const span: number = width(relief);
    const offset: number = wrap(t - relief.phases.start);
    if (s <= s0 || s >= s1 || offset >= span) return [0, 0, 0, 0, 0, 0];
    const su: number = (relief.rows - 3) / (s1 - s0);
    const sv: number = (relief.columns - 3) / span;
    const [iu, wu, du, eu] = second(
      ((s - s0) / (s1 - s0)) * (relief.rows - 3),
      relief.rows,
    );
    const [iv, wv, dv, ev] = second(
      (offset / span) * (relief.columns - 3),
      relief.columns,
    );
    const out: number[] = [0, 0, 0, 0, 0, 0];
    for (let a: number = 0; a < 4; a++)
      for (let b: number = 0; b < 4; b++) {
        const h: number = net[(iu + a) * relief.columns + iv + b]!;
        out[0]! += wu[a]! * wv[b]! * h;
        out[1]! += du[a]! * wv[b]! * h * su;
        out[2]! += wu[a]! * dv[b]! * h * sv;
        out[3]! += eu[a]! * wv[b]! * h * su * su;
        out[4]! += du[a]! * dv[b]! * h * su * sv;
        out[5]! += wu[a]! * ev[b]! * h * sv * sv;
      }
    return out;
  }
}

/*
 * A sum of scaled vectors.
 */
function combine(
  ...terms: [number, AutoMovieVector3Tuple][]
): AutoMovieVector3Tuple {
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  for (const [k, v] of terms)
    for (let i: number = 0; i < 3; i++) out[i] += k * v[i]!;
  return out;
}

/*
 * Phase reduced to `[0, 2 pi)`.
 */
function wrap(t: number): number {
  const r: number = t % (2 * Math.PI);
  return r < 0 ? r + 2 * Math.PI : r;
}

/*
 * basis with the weights' second derivatives with respect to x.
 */
function second(
  x: number,
  count: number,
): [number, number[], number[], number[]] {
  const [i, w, d] = basis(x, count);
  const f: number = x - i;
  return [i, w, d, [1 - f, 3 * f - 2, 1 - 3 * f, f]];
}

/*
 * First control index of the span holding parameter x, the span's four weights
 * and their derivatives with respect to x.
 */
function basis(x: number, count: number): [number, number[], number[]] {
  const i: number = Math.min(count - 4, Math.max(0, Math.floor(x)));
  const f: number = x - i;
  return [
    i,
    [
      (1 - f) ** 3 / 6,
      (3 * f ** 3 - 6 * f ** 2 + 4) / 6,
      (-3 * f ** 3 + 3 * f ** 2 + 3 * f + 1) / 6,
      f ** 3 / 6,
    ],
    [
      -((1 - f) ** 2) / 2,
      (3 * f ** 2 - 4 * f) / 2,
      (-3 * f ** 2 + 2 * f + 1) / 2,
      f ** 2 / 2,
    ],
  ];
}
