import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionBandEdge,
  IAutoMovieConstructionPortBand,
  IAutoMovieConstructionPortField,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineConstructionPortField } from "./AutoMovieEngineConstructionPortField";
import { AutoMovieEngineSolidVector } from "./AutoMovieEngineSolidVector";
import { invertConstructionRailPhase } from "../internal/solid-construction/invertConstructionRailPhase";

/**
 * A port's band whose seams are exact at every clock, each meeting its side G2.
 *
 * The band blends each side's own surface read past its seam (construction.md,
 * Ports), with `s` the cross share and `c` the clock:
 *
 * ```text
 * S(s, c) = W(s) A(sigma(s), c) + W(1 - s) B(sigma(1 - s), c),   W(s) = (1 - s)^3 (1 + 3 s + 6 s^2),   sigma(s) = s (1 + 3 s) / (1 + 3 s + 6 s^2)
 * ```
 *
 * `W` is the quintic Hermite value weight, flat to second order at both ends,
 * and `W sigma` the first-derivative weight, so at a column the band leaves
 * each seam with the column strip's ribbons. `A` reads the host from the port
 * curve inward; `B` reflects the part across its rail (`REFLECTED`), reading
 * only its rail and kept side. A weight flat to order n blends Gn (E.
 * Hartmann, "Parametric Gn blending of curves and surfaces", The Visual
 * Computer 17, 2001). Every derivative is the chain rule on the sides' own
 * 2-jets, so no third derivative is needed, unlike a band spanned from seam
 * 2-jets alone. Each side is read at most `sigma(1) = 0.4` of its ribbon.
 *
 * Clock fields join per-column values by the periodic cubic: the port curve's
 * share, each side's cross speed `g`, the part's phase `chi(c) = sense c +
 * delta(c)`, and a curved rail's station `rho`. The host's trim and the part's
 * rail cycle read the same fields (`IAutoMovieSolidCycle.IExact`). Between
 * seams the band differs from the column strip by third-order terms.
 */
export namespace AutoMovieEngineConstructionPortBand {
  /**
   * Build the band, or the reason it cannot be built.
   *
   * @param input The sides, the port curve and the column strip's results.
   * @returns The band, or the refusal.
   */
  export function create(
    input: IAutoMovieConstructionPortBand.IInput,
  ): IAutoMovieResult<IAutoMovieConstructionBandEdge> {
    const {
      host,
      curve,
      child,
      childPhases,
      field,
      length: L,
    }: IAutoMovieConstructionPortBand.IInput = input;
    const n: number = childPhases.length;
    const turn: number = 2 * Math.PI;
    /** Read column `k`'s clock, in radians. */
    function clock(k: number): number {
      return (turn * k) / n;
    }
    if (field.length !== n || curve.addresses.length !== n)
      return {
        success: false,
        reason: `the band has ${n} columns, ${field.length} factors and ${curve.addresses.length} port points`,
      };

    // Each column's cross speeds, the column strip's own ribbons: factor times the column's chord over each side's speed along its direction.
    const sense: number = Math.sign(childPhases[n - 1]! - childPhases[0]!);
    const starts: number[] = [];
    const ends: number[] = [];
    for (let k: number = 0; k < n; ++k) {
      const [u, v]: V2 = curve.addresses[k]!;
      const h: IAutoMovieSolidSurface.IJet = host.jet(u, v);
      const station: number = child.rail.at(childPhases[k]!)[0];
      const far: IAutoMovieSolidSurface.IJet = child.surface.jet(
        station,
        childPhases[k]!,
      );
      const chord: number = AutoMovieEngineSolidVector.norm(
        AutoMovieEngineSolidVector.sub(far.p, h.p),
      );
      const [du, dv]: V2 = curve.inward[k]!;
      const speed: number = AutoMovieEngineSolidVector.norm(
        AutoMovieEngineSolidVector.combine([
          [du, h.u],
          [dv, h.v],
        ]),
      );
      starts.push((field[k]! * chord) / speed);
      ends.push((field[k]! * chord) / AutoMovieEngineSolidVector.norm(far.u));
    }
    const ga: IAutoMovieConstructionPortField.IField = AutoMovieEngineConstructionPortField.periodic(
      starts,
    );
    const gb: IAutoMovieConstructionPortField.IField = AutoMovieEngineConstructionPortField.periodic(
      ends,
    );
    const delta: IAutoMovieConstructionPortField.IField = AutoMovieEngineConstructionPortField.periodic(
      childPhases.map(
        (phase: number, k: number): number => phase - sense * clock(k),
      ),
    );

    // Admission from the fields' own bounds: positive speeds and a monotone correspondence.
    if (ga.bounds[0] <= 0 || gb.bounds[0] <= 0)
      return {
        success: false,
        reason:
          "a side's cross speed between the band's columns is not positive",
      };
    if (
      !(
        sense !== 0 &&
        (sense > 0 ? 1 + delta.slopes[0] > 0 : 1 - delta.slopes[1] > 0)
      )
    )
      return {
        success: false,
        reason:
          "the part's phase between the band's columns does not advance with its clock",
      };

    /** Read the part's phase at a band clock, with two derivatives. */
    function phase(c: number): [number, number, number] {
      const [x, x1, x2]: [number, number, number] = delta.at(c);
      return [sense * c + x, sense + x1, x2];
    }

    // Every reading inside its side's domain, span by span: over the clocks of one column span each field lies within its controls
    // there (`IAutoMovieConstructionPortField.IField.range`). The host is read at the station `y0 + a cos c (r - t g)`, the part at `rho(chi) - into t g`, for
    // `t` in `[0, sigma(1)]`.
    const y0: number = (curve.reach[0] + curve.reach[1]) / 2;
    for (let k: number = 0; k < n; ++k) {
      const [from, to]: [number, number] = [clock(k), clock(k + 1)];
      if (host.domain !== undefined) {
        const r: [number, number] = curve.share.range(from, to);
        const g: [number, number] = ga.range(from, to);
        const factors: [number, number] = [r[0] - SIGMA_END * g[1], r[1]];
        const cosines: number[] = [Math.cos(from), Math.cos(to)];
        if (Math.floor(from / Math.PI) !== Math.floor(to / Math.PI))
          cosines.push(Math.floor(to / Math.PI) % 2 === 0 ? 1 : -1);
        const products: number[] = cosines.flatMap((w: number): number[] => [
          w * factors[0],
          w * factors[1],
        ]);
        if (
          y0 + curve.semi * Math.min(...products) < host.domain[0] ||
          y0 + curve.semi * Math.max(...products) > host.domain[1]
        )
          return {
            success: false,
            reason: `the band reads the host past its domain inside the port curve between columns ${k} and ${k + 1}`,
          };
      }
      if (child.surface.domain !== undefined) {
        const rho: [number, number] = child.rail.range(
          phase(from)[0],
          phase(to)[0],
        );
        const reach: number = SIGMA_END * gb.range(from, to)[1];
        if (
          rho[0] - Math.max(0, -child.into * reach) < child.surface.domain[0] ||
          rho[1] + Math.max(0, child.into * reach) > child.surface.domain[1]
        )
          return {
            success: false,
            reason: `the band reads the part past its domain on its kept side of its rail between columns ${k} and ${k + 1}`,
          };
      }
    }

    /** Read the rail's chart curve on the part at a band clock. */
    function rail(c: number): ICurve2 {
      const [chi, chi1, chi2]: [number, number, number] = phase(c);
      const [r, r1, r2]: [number, number, number] = child.rail.at(chi);
      return {
        p: [r, chi],
        d1: [r1 * chi1, chi1],
        d2: [r2 * chi1 * chi1 + r1 * chi2, chi2],
      };
    }

    /** Read the host's reading direction `g d`, into the port curve. */
    function inside(c: number): ICurve2 {
      const [g, g1, g2]: [number, number, number] = ga.at(c);
      const { d, first, second }: { d: V2; first: V2; second: V2 } =
        curve.direction(c);
      return {
        p: [g * d[0], g * d[1]],
        d1: [g1 * d[0] + g * first[0], g1 * d[1] + g * first[1]],
        d2: [
          g2 * d[0] + 2 * g1 * first[0] + g * second[0],
          g2 * d[1] + 2 * g1 * first[1] + g * second[1],
        ],
      };
    }

    /** Read the part's direction `g (into, 0)` from rail into kept side. */
    function kept(c: number): ICurve2 {
      const [g, g1, g2]: [number, number, number] = gb.at(c);
      return {
        p: [g * child.into, 0],
        d1: [g1 * child.into, 0],
        d2: [g2 * child.into, 0],
      };
    }

    const surface: IAutoMovieSolidSurface = {
      name: input.name,
      orientation: input.orientation,
      period: turn,
      domain: [0, L],
      jet: (u: number, c: number): IAutoMovieSolidSurface.IJet => {
        const s: number = u / L;
        const zero: AutoMovieVector3Tuple = [0, 0, 0];
        let out: IJet2 = {
          p: zero,
          s: zero,
          v: zero,
          ss: zero,
          sv: zero,
          vv: zero,
        };

        // Each side's term vanishes with its whole 2-jet at the other side's seam (`W(1) = W'(1) = W''(1) = 0`).
        if (s !== 1) {
          const edge: ICreateEdge = curve.at(c);
          out = add(
            out,
            weigh(
              side(
                host,
                { p: edge.point, d1: edge.first, d2: edge.second },
                inside(c),
                sigma(s)[0],
                DIRECT,
              ),
              s,
              1,
            ),
          );
        }
        if (s !== 0)
          out = add(
            out,
            weigh(
              side(child.surface, rail(c), kept(c), sigma(1 - s)[0], REFLECTED),
              1 - s,
              -1,
            ),
          );
        return {
          p: out.p,
          u: scale(out.s, 1 / L),
          v: out.v,
          uu: scale(out.ss, 1 / (L * L)),
          uv: scale(out.sv, 1 / L),
          vv: out.vv,
        };
      },
    };
    const value: IAutoMovieConstructionBandEdge = {
      surface,
      rail: (c: number): V2 => rail(c).p,
      clock: (target: number): number =>
        invertConstructionRailPhase(phase, sense, turn, target),
    };
    return { success: true, value };
  }

  /**
   * Carry a band in by a cross profile: `band + shaped - plain`.
   *
   * `shaped` and `plain` are the profiled and plain column strips
   * (`AutoMovieEngineConstructionSplitBand.profiled`), all in the band's
   * chart. The result keeps the band's name, orientation, period and domain.
   */
  export function carried(
    band: IAutoMovieSolidSurface,
    shaped: IAutoMovieSolidSurface,
    plain: IAutoMovieSolidSurface,
  ): IAutoMovieSolidSurface {
    return {
      ...band,
      jet: (u: number, c: number): IAutoMovieSolidSurface.IJet => {
        const [a, b, e]: [
          IAutoMovieSolidSurface.IJet,
          IAutoMovieSolidSurface.IJet,
          IAutoMovieSolidSurface.IJet,
        ] = [band.jet(u, c), shaped.jet(u, c), plain.jet(u, c)];
        /** Sum `x + y - z`. */
        function sum(x: AutoMovieVector3Tuple, y: AutoMovieVector3Tuple, z: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
          return AutoMovieEngineSolidVector.combine([
            [1, x],
            [1, y],
            [-1, z],
          ]);
        }
        return {
          p: sum(a.p, b.p, e.p),
          u: sum(a.u, b.u, e.u),
          v: sum(a.v, b.v, e.v),
          uu: sum(a.uu, b.uu, e.uu),
          uv: sum(a.uv, b.uv, e.uv),
          vv: sum(a.vv, b.vv, e.vv),
        };
      },
    };
  }

  /** `sigma(1)`, the farthest cross parameter either side is read at. */
  const SIGMA_END: number = 0.4;

  /**
   * Read `sigma(s) = s (1 + 3 s) / (1 + 3 s + 6 s^2)` and two derivatives.
   *
   * The denominator has no real root.
   */
  function sigma(s: number): [number, number, number] {
    const N: number = s + 3 * s * s;
    const N1: number = 1 + 6 * s;
    const D: number = 1 + 3 * s + 6 * s * s;
    const D1: number = 3 + 12 * s;
    const value: number = N / D;
    const first: number = (N1 * D - N * D1) / (D * D);
    const second: number =
      ((6 * D - N * 12) * D - 2 * D1 * (N1 * D - N * D1)) / (D * D * D);
    return [value, first, second];
  }

  /** Read the weight `W(s) = (1 - s)^3 (1 + 3 s + 6 s^2)`, two derivatives. */
  function hermite(s: number): [number, number, number] {
    return [
      1 - s * s * s * (10 - 15 * s + 6 * s * s),
      -30 * s * s * (1 - 2 * s + s * s),
      -60 * s * (1 - 3 * s + 2 * s * s),
    ];
  }

  /**
   * Weigh one side's blend term `W(t) E(sigma(t), c)` at its own share `t`.
   *
   * Cross derivatives turn into the band's share `s` by `ds / dt = sign`.
   */
  function weigh(E: IJet2, t: number, sign: 1 | -1): IJet2 {
    const [W, W1, W2]: [number, number, number] = hermite(t);
    const [, g1, g2]: [number, number, number] = sigma(t);
    return {
      p: scale(E.p, W),
      s: scale(
        AutoMovieEngineSolidVector.combine([
          [W1, E.p],
          [W * g1, E.s],
        ]),
        sign,
      ),
      ss: AutoMovieEngineSolidVector.combine([
        [W2, E.p],
        [2 * W1 * g1 + W * g2, E.s],
        [W * g1 * g1, E.ss],
      ]),
      v: scale(E.v, W),
      sv: scale(
        AutoMovieEngineSolidVector.combine([
          [W1, E.v],
          [W * g1, E.sv],
        ]),
        sign,
      ),
      vv: scale(E.vv, W),
    };
  }

  /** The host's reading nodes: the surface itself, one node of weight 1. */
  const DIRECT: readonly (readonly [number, number])[] = [[1, 1]];

  /**
   * The part's reading nodes `(lambda, kappa)`: Hestenes' reflection.
   *
   * M. R. Hestenes, "Extension of the range of a differentiable function",
   * Duke Math. J. 8, 1941. `sum kappa = 1`, `sum kappa lambda = -1` and `sum
   * kappa lambda^2 = 1`, so `sum kappa F(x + lambda t m)` matches the 2-jet of
   * `F(x - t m)` at the rail while reading only the rail and kept side. Nodes
   * 0, 1/2 and 1 read as far past the rail as the host past the port curve.
   */
  const REFLECTED: readonly (readonly [number, number])[] = [
    [0, 6],
    [0.5, -8],
    [1, 3],
  ];

  /**
   * Extend a kept surface across a chart edge with the port's reflected
   * two-jet. The share advances away from the edge into the blend.
   */
  export function extendKeptSide(
    surface: IAutoMovieSolidSurface,
    edge: ICurve2,
    direction: ICurve2,
    share: number,
  ): IJet2 {
    const [f, f1, f2] = sigma(share);
    const j: IJet2 = side(surface, edge, direction, f, REFLECTED);
    return {
      p: j.p,
      s: scale(j.s, f1),
      v: j.v,
      ss: AutoMovieEngineSolidVector.combine([
        [f1 * f1, j.ss],
        [f2, j.s],
      ]),
      sv: scale(j.sv, f1),
      vv: j.vv,
    };
  }

  /**
   * Read a side `sum kappa F(x(c) + lambda t m(c))` with its `(t, c)` 2-jet.
   *
   * The 2-jet is the chain rule on the surface's own 2-jet at each node.
   */
  function side(
    surface: IAutoMovieSolidSurface,
    x: ICurve2,
    m: ICurve2,
    t: number,
    nodes: readonly (readonly [number, number])[],
  ): IJet2 {
    let out: IJet2 = {
      p: [0, 0, 0],
      s: [0, 0, 0],
      v: [0, 0, 0],
      ss: [0, 0, 0],
      sv: [0, 0, 0],
      vv: [0, 0, 0],
    };
    for (const [lambda, kappa] of nodes) {
      const qt: V2 = [lambda * m.p[0], lambda * m.p[1]];
      const qc: V2 = [
        x.d1[0] + lambda * t * m.d1[0],
        x.d1[1] + lambda * t * m.d1[1],
      ];
      const qtc: V2 = [lambda * m.d1[0], lambda * m.d1[1]];
      const qcc: V2 = [
        x.d2[0] + lambda * t * m.d2[0],
        x.d2[1] + lambda * t * m.d2[1],
      ];
      const j: IAutoMovieSolidSurface.IJet = surface.jet(
        x.p[0] + lambda * t * m.p[0],
        x.p[1] + lambda * t * m.p[1],
      );
      /** Push a chart vector through the surface's first derivatives. */
      function J(a: V2): AutoMovieVector3Tuple {
        return AutoMovieEngineSolidVector.combine([
          [a[0], j.u],
          [a[1], j.v],
        ]);
      }
      /** Read the surface's second derivative along chart vectors `a`, `b`. */
      function H(a: V2, b: V2): AutoMovieVector3Tuple {
        return AutoMovieEngineSolidVector.combine([
          [a[0] * b[0], j.uu],
          [a[0] * b[1] + a[1] * b[0], j.uv],
          [a[1] * b[1], j.vv],
        ]);
      }
      out = add(out, {
        p: scale(j.p, kappa),
        s: scale(J(qt), kappa),
        v: scale(J(qc), kappa),
        ss: scale(H(qt, qt), kappa),
        sv: scale(
          AutoMovieEngineSolidVector.combine([
            [1, H(qt, qc)],
            [1, J(qtc)],
          ]),
          kappa,
        ),
        vv: scale(
          AutoMovieEngineSolidVector.combine([
            [1, H(qc, qc)],
            [1, J(qcc)],
          ]),
          kappa,
        ),
      });
    }
    return out;
  }

  /** Sum two 2-jets. */
  function add(a: IJet2, b: IJet2): IJet2 {
    return {
      p: AutoMovieEngineSolidVector.combine([
        [1, a.p],
        [1, b.p],
      ]),
      s: AutoMovieEngineSolidVector.combine([
        [1, a.s],
        [1, b.s],
      ]),
      v: AutoMovieEngineSolidVector.combine([
        [1, a.v],
        [1, b.v],
      ]),
      ss: AutoMovieEngineSolidVector.combine([
        [1, a.ss],
        [1, b.ss],
      ]),
      sv: AutoMovieEngineSolidVector.combine([
        [1, a.sv],
        [1, b.sv],
      ]),
      vv: AutoMovieEngineSolidVector.combine([
        [1, a.vv],
        [1, b.vv],
      ]),
    };
  }

  /** Scale a vector by a number. */
  function scale(a: AutoMovieVector3Tuple, k: number): AutoMovieVector3Tuple {
    return [a[0] * k, a[1] * k, a[2] * k];
  }

  /** A port curve's chart point with two clock derivatives. */
  interface ICreateEdge {
    point: V2;
    first: V2;
    second: V2;
  }
}

/** A chart point or chart derivative. */
type V2 = [number, number];
/** A chart curve's point with two derivatives in the band's clock. */
interface ICurve2 {
  p: V2;
  d1: V2;
  d2: V2;
}

/** A field's 2-jet in its cross parameter `s` and the band's clock `v`. */
interface IJet2 {
  p: AutoMovieVector3Tuple;
  s: AutoMovieVector3Tuple;
  v: AutoMovieVector3Tuple;
  ss: AutoMovieVector3Tuple;
  sv: AutoMovieVector3Tuple;
  vv: AutoMovieVector3Tuple;
}
