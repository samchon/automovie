import type { AutoMovieVector3Tuple, IAutoMovieLoftCapRead, IAutoMovieLoftChain, IAutoMovieLoftCoefficientSource, IAutoMovieLoftSectionJet, IAutoMovieLoftSurfaceJet, IAutoMovieSolidSurface, IAutoMovieStationHermite, IAutoMovieViewAxisJet } from "@automovie/interface";
import { AutoMovieEngineConstruction } from "../../../geometry/AutoMovieEngineConstruction";
import { AutoMovieEngineLoftCapRead } from "../../../geometry/AutoMovieEngineLoftCapRead";
import { AutoMovieEngineLoftChain } from "../../../geometry/AutoMovieEngineLoftChain";
import { AutoMovieEngineLoftCoefficientSource } from "../../../geometry/AutoMovieEngineLoftCoefficientSource";
import { AutoMovieEngineLoftFrameSource } from "../../../geometry/AutoMovieEngineLoftFrameSource";
import { AutoMovieEngineLoftReliefCompose } from "../../../geometry/AutoMovieEngineLoftReliefCompose";
import { AutoMovieEngineLoftSection } from "../../../geometry/AutoMovieEngineLoftSection";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineSplineCurve } from "../../../geometry/AutoMovieEngineSplineCurve";
import { AutoMovieEngineStationHermite } from "../../../geometry/AutoMovieEngineStationHermite";

export function at(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): IAutoMovieLoftSurfaceJet {
  if (chain.solid !== undefined) {
    AutoMovieEngineLoftChain.bracket(chain, s);
    const j: IAutoMovieSolidSurface.IJet = chain.solid.surface.jet(s, t);
    return { p: j.p, s: j.u, t: j.v, ss: j.uu, st: j.uv, tt: j.vv };
  }
  // The station's part (its section coefficients and plane with their two
  // station derivatives) is the same for every phase of one jet.
  const station: IStation = stationOf(chain, s);
  const { f }: IStation = station;

  // Section values in the plane: x, z and their phase derivatives at the
  // value, the station slope and the station curvature of the coefficients.
  const n: number = chain.order;
  fill(station, n, t);
  const local: IAutoMovieLoftSectionJet =
    station.native === null
      ? section(station.controls!, n, t)
      : station.native(t);
  const jet: IAutoMovieLoftSurfaceJet = AutoMovieEngineConstruction.loftWorldJet(
    local,
    f,
  );

  // The lift a shape law writes moves points along w = v x u by the station
  // Hermite of its values, quintic where it carries curvatures, as in AutoMovieEngineLoftChain.ring.
  if (station.lift !== undefined) lift(jet, station.lift, n, t);

  // Original native readers and chains add the same reliefs after lift.
  AutoMovieEngineLoftReliefCompose.jet(jet, chain.reliefs ?? [], s, t);
  return jet;
}

/*
 * One interval's endpoint arrays, weights and combined derivative rows.
 */
interface IControls {
  /*
   * Lower endpoint, unchanged for the immutable chain's lifetime.
   */
  a: IAutoMovieStationHermite.IEnd;
  /*
   * Upper endpoint.
   */
  b: IAutoMovieStationHermite.IEnd;
  /*
   * Value, slope and curvature interpolation weights.
   */
  weights: number[][];
  /*
   * Three coefficient rows; lazy rows contain holes until their support is
   * read.
   */
  c: number[][];
}

/*
 * A station's plane, section controls and optional lift controls.
 */
interface IStation {
  /*
   * Actual basis controls only on the legacy branch; no fabricated rows on a
   * native station.
   */
  controls: IControls | null;
  /*
   * Actual local total2 generator, absent only on the existing basis branch.
   */
  native: ((phi: number) => IAutoMovieLoftSectionJet) | null;
  /*
   * Plane and its first and second station derivatives.
   */
  f: number[][];
  /*
   * One byte per spline control; absent for the original eager path.
   */
  filled?: Uint8Array;
  /*
   * Lift preparation, independent of phase.
   */
  lift?: ILift;
}

/*
 * Lift rows use identical x/z blocks for the existing spline reader.
 */
interface ILift extends IControls {
  /*
   * Normal direction and its first two station derivatives.
   */
  directions: AutoMovieVector3Tuple[];
}

/*
 * A station's part of a jet: its section, plane and lift controls.
 */
function stationOf(chain: IAutoMovieLoftChain, s: number): IStation {
  const cap: IAutoMovieLoftCapRead.IJetResult =
    AutoMovieEngineLoftCapRead.jet(chain, s);
  if (cap !== null) {
    return { controls: null, ...cap };
  }
  const [lo, hi]: [number, number] = AutoMovieEngineLoftChain.bracket(
    chain,
    s,
  );
  const a: IAutoMovieLoftChain.ILayer = chain.layers[lo]!;
  const b: IAutoMovieLoftChain.ILayer = chain.layers[hi]!;
  const H: number = b.y - a.y;
  const u: number = Math.min(1, Math.max(0, (s - a.y) / H));
  const native: ((phi: number) => IAutoMovieLoftSectionJet) | null =
    AutoMovieEngineLoftSection.jet(chain, s);
  const w: number[][] = [0, 1, 2].map((order: number): number[] =>
    AutoMovieEngineStationHermite.weights(u, H, order as 0 | 1 | 2, true),
  );

  // Section coefficients and plane, each with its two station derivatives.
  const source: IAutoMovieLoftCoefficientSource.IControls | null =
    native === null
      ? AutoMovieEngineLoftCoefficientSource.controls(chain, s)
      : null;
  const coefficientWeights: number[][] =
    native !== null
      ? []
      : source === null
        ? w
        : [0, 1, 2].map((order: number): number[] =>
            AutoMovieEngineLoftCoefficientSource.weights(
              source,
              order as 0 | 1 | 2,
            ),
          );
  const ca: IAutoMovieStationHermite.IEnd = source?.a ?? {
    value: a.coefficients,
    slope: a.slopes,
    curvature: a.curvatures!,
  };
  const cb: IAutoMovieStationHermite.IEnd = source?.b ?? {
    value: b.coefficients,
    slope: b.slopes,
    curvature: b.curvatures!,
  };
  const n: number = chain.order;
  const lazy: boolean =
    native === null &&
    chain.basis === "spline" &&
    n > 0 &&
    a.coefficients.length === 2 * n &&
    b.coefficients.length === 2 * n &&
    liftFits(a, n) &&
    liftFits(b, n);
  const c: number[][] = coefficientWeights.map((x: number[]): number[] =>
    lazy
      ? new Array<number>(2 * n)
      : AutoMovieEngineStationHermite.combine(ca, cb, x),
  );
  const actual: IAutoMovieViewAxisJet.IJet | null =
    AutoMovieEngineLoftFrameSource.actual(a, b, s);
  let f: number[][];
  if (actual !== null)
    f = [actual.value, actual.first, actual.second].map(
      (value: IAutoMovieViewAxisJet.IJet["value"]): number[] => [
        ...value.origin,
        ...value.u,
        ...value.v,
      ],
    );
  else {
    const fa: IAutoMovieStationHermite.IEnd =
      AutoMovieEngineStationHermite.frameEnd(a);
    const fb: IAutoMovieStationHermite.IEnd =
      AutoMovieEngineStationHermite.frameEnd(b);
    f = w.map((x: number[]): number[] =>
      AutoMovieEngineStationHermite.combine(fa, fb, x),
    );
  }
  const station: IStation = {
    controls:
      native === null
        ? { a: ca, b: cb, weights: coefficientWeights, c }
        : null,
    native,
    f,
  };
  if (lazy) station.filled = new Uint8Array(n);
  if (a.lift !== undefined || b.lift !== undefined) {
    const zero: number[] = new Array<number>(n).fill(0);
    const quintic: boolean =
      a.liftCurvatures !== undefined && b.liftCurvatures !== undefined;
    const ea: IAutoMovieStationHermite.IEnd = {
      value: a.lift ?? zero,
      slope: a.liftSlopes ?? zero,
      ...(quintic ? { curvature: a.liftCurvatures! } : {}),
    };
    const eb: IAutoMovieStationHermite.IEnd = {
      value: b.lift ?? zero,
      slope: b.liftSlopes ?? zero,
      ...(quintic ? { curvature: b.liftCurvatures! } : {}),
    };
    const weights: number[][] = [0, 1, 2].map((order: number): number[] =>
      AutoMovieEngineStationHermite.weights(
        u,
        H,
        order as 0 | 1 | 2,
        quintic,
      ),
    );
    const rows: number[][] = weights.map((x: number[]): number[] => {
      if (lazy) return new Array<number>(2 * n);
      const row: number[] = AutoMovieEngineStationHermite.combine(ea, eb, x);
      return [...row, ...row];
    });
    const U: AutoMovieVector3Tuple[] = f.map(
      (x: number[]): AutoMovieVector3Tuple => [x[3]!, x[4]!, x[5]!],
    );
    const W: AutoMovieVector3Tuple[] = f.map(
      (x: number[]): AutoMovieVector3Tuple => [x[6]!, x[7]!, x[8]!],
    );
    station.lift = {
      a: ea,
      b: eb,
      weights,
      c: rows,
      directions: [
        AutoMovieEngineSolidVector.cross(W[0]!, U[0]!),
        AutoMovieEngineSolidVector.sum(
          AutoMovieEngineSolidVector.cross(W[1]!, U[0]!),
          AutoMovieEngineSolidVector.cross(W[0]!, U[1]!),
        ),
        AutoMovieEngineSolidVector.sum(
          AutoMovieEngineSolidVector.cross(W[2]!, U[0]!),
          scale(AutoMovieEngineSolidVector.cross(W[1]!, U[1]!), 2),
          AutoMovieEngineSolidVector.cross(W[0]!, U[2]!),
        ),
      ],
    };
  }
  return station;
}

/*
 * Keep malformed lift layouts on the old doubled-row path; this does not
 * reject an input.
 */
function liftFits(layer: IAutoMovieLoftChain.ILayer, n: number): boolean {
  return (
    (layer.lift === undefined || layer.lift.length === n) &&
    (layer.liftSlopes === undefined || layer.liftSlopes.length === n) &&
    (layer.liftCurvatures === undefined || layer.liftCurvatures.length === n)
  );
}

/*
 * Fill the same periodic support read by SplineCurve.jet, without changing
 * its arithmetic.
 */
function fill(station: IStation, n: number, t: number): void {
  const controls: IControls | null = station.controls;
  if (station.filled === undefined || controls === null) return;
  const u: number = ((((t / (2 * Math.PI)) % 1) + 1) % 1) * n;
  const i: number = Math.min(n - 1, Math.floor(u));
  for (let offset: number = -1; offset <= 2; offset++) {
    const j: number = (i + offset + n) % n;
    if (station.filled[j] === 1) continue;
    for (let order: number = 0; order < 3; order++) {
      const w: number[] = controls.weights[order]!;
      controls.c[order]![j] = AutoMovieEngineStationHermite.component(
        controls.a,
        controls.b,
        w,
        j,
      );
      controls.c[order]![n + j] = AutoMovieEngineStationHermite.component(
        controls.a,
        controls.b,
        w,
        n + j,
      );
      if (station.lift !== undefined) {
        const l: ILift = station.lift;
        const value: number = AutoMovieEngineStationHermite.component(
          l.a,
          l.b,
          l.weights[order]!,
          j,
        );
        l.c[order]![j] = value;
        l.c[order]![n + j] = value;
      }
    }
    station.filled[j] = 1;
  }
}

/*
 * A section's `[x, z, x_t, z_t, x_tt, z_tt]` at one phase.
 */
type J = [number, number, number, number, number, number];

/*
 * Read exactly the required local total2 from the unchanged complete legacy
 * basis.
 */
function section(
  controls: ISectionControls,
  n: number,
  t: number,
): IAutoMovieLoftSectionJet {
  const q0: J = AutoMovieEngineSplineCurve.jet(controls.c[0]!, n, t);
  const q1: J = AutoMovieEngineSplineCurve.jet(controls.c[1]!, n, t);
  const q2: J = AutoMovieEngineSplineCurve.jet(controls.c[2]!, n, t);
  return {
    p: [q0[0], q0[1]],
    s: [q1[0], q1[1]],
    t: [q0[2], q0[3]],
    ss: [q2[0], q2[1]],
    st: [q1[2], q1[3]],
    tt: [q0[4], q0[5]],
  };
}

/*
 * Add the lift `h(s, t) w(s)` and its derivatives to a jet, `w = v x u`; the
 * lift takes the quintic rule where both layers carry its curvatures, with `w'
 * = v' x u + v x u'` and `w'' = v'' x u + 2 v' x u' + v x u''`.
 */
function lift(
  jet: IAutoMovieLoftSurfaceJet,
  prepared: ILiftPrepared,
  n: number,
  t: number,
): void {
  // The lift values interpolate over phase as the x block of a section.
  const h: J[] = prepared.c.map((x: number[]): J =>
    AutoMovieEngineSplineCurve.jet(x, n, t),
  );
  const [w0, w1, w2] = prepared.directions as [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ];
  jet.p = AutoMovieEngineSolidVector.sum(jet.p, scale(w0, h[0]![0]));
  jet.s = AutoMovieEngineSolidVector.sum(
    jet.s,
    scale(w0, h[1]![0]),
    scale(w1, h[0]![0]),
  );
  jet.t = AutoMovieEngineSolidVector.sum(jet.t, scale(w0, h[0]![2]));
  jet.ss = AutoMovieEngineSolidVector.sum(
    jet.ss,
    scale(w0, h[2]![0]),
    scale(w1, 2 * h[1]![0]),
    scale(w2, h[0]![0]),
  );
  jet.st = AutoMovieEngineSolidVector.sum(
    jet.st,
    scale(w0, h[1]![2]),
    scale(w1, h[0]![2]),
  );
  jet.tt = AutoMovieEngineSolidVector.sum(jet.tt, scale(w0, h[0]![4]));
}

/*
 * Vector times a scalar.
 */
function scale(v: readonly number[], k: number): AutoMovieVector3Tuple {
  return [v[0]! * k, v[1]! * k, v[2]! * k];
}

interface ISectionControls {
  c: number[][];
}

interface ILiftPrepared {
  c: number[][];
  directions: AutoMovieVector3Tuple[];
}
