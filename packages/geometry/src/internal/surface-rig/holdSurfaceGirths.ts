import type { IAutoMovieSurfaceNetwork } from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { interpolateSpline } from "../mesh-sweep/interpolateSpline";
import { periodicBSplineWeights } from "../periodic-bspline/periodicBSplineWeights";
import { GAUSS_LEGENDRE_FIVE } from "./GAUSS_LEGENDRE_FIVE";
import { HOLD_SURFACE_GIRTHS_TOLERANCE } from "./HOLD_SURFACE_GIRTHS_TOLERANCE";
import type { IHoldSurfaceGirthsLevelResult } from "./IHoldSurfaceGirthsLevelResult";
import { solveGirthRingSystem } from "./solveGirthRingSystem";
import type { IAutoMovieHoldSurfaceGirths } from "../../geometry/surface/IAutoMovieHoldSurfaceGirths";

/** Solve radial factors for declared Catmull-Clark limit perimeters. */
export function holdSurfaceGirths(
  props: IAutoMovieHoldSurfaceGirths.IProps,
): void {
  const declared: [IAutoMovieSurfaceNetwork.IRing, number][] = (
    props.network.rings ?? []
  ).flatMap(
    (
      ring: IAutoMovieSurfaceNetwork.IRing,
    ): [IAutoMovieSurfaceNetwork.IRing, number][] =>
      ring.hold?.type === "perimeter" ? [[ring, ring.hold.perimeter]] : [],
  );
  if (declared.length === 0) return;

  // the sweep and u of a ring running round one sweep at one u, or null
  function level(
    ring: IAutoMovieSurfaceNetwork.IRing,
  ): IHoldSurfaceGirthsLevelResult | null {
    const first: IAutoMovieSurfaceNetwork.IEdge | undefined = ring.edges[0];
    if (first === undefined || first.type !== "sweep") return null;
    let turn: number = 0;
    for (const edge of ring.edges) {
      if (
        edge.type !== "sweep" ||
        edge.sweep !== first.sweep ||
        edge.from.u !== first.from.u ||
        edge.to.u !== first.from.u
      )
        return null;
      turn += edge.to.v - edge.from.v;
    }
    return { sweep: first.sweep, u: first.from.u, turn };
  }

  // each vertex's neighbours, faces and boundary edges
  const neighbours: Array<Set<number>> = Array.from(
    { length: props.vertices },
    (): Set<number> => new Set(),
  );
  const valence: Int32Array = new Int32Array(props.vertices);
  const directed: Set<string> = new Set();
  const together: Set<string> = new Set();
  for (const face of props.faces)
    for (let k: number = 0; k < face.length; ++k) {
      const a: number = face[k]!;
      const b: number = face[(k + 1) % face.length]!;
      neighbours[a]!.add(b);
      neighbours[b]!.add(a);
      ++valence[a]!;
      directed.add(`${a},${b}`);
      for (const c of face) if (c !== a) together.add(`${a},${c}`);
    }
  function regular(v: number): boolean {
    if (valence[v] !== 4 || neighbours[v]!.size !== 4) return false;
    for (const w of neighbours[v]!)
      if (!directed.has(`${v},${w}`) || !directed.has(`${w},${v}`))
        return false;
    return true;
  }

  interface IGirth {
    name: string;
    sweep: string;
    u: number;
    perimeter: number;
    members: number[];
    across: Int32Array;
    controls: Float64Array;
    value: number;
  }
  const girths: IGirth[] = declared.map(
    ([ring, perimeter]: [IAutoMovieSurfaceNetwork.IRing, number]): IGirth => {
      if (perimeter <= 0)
        throw new Error(`ring ${ring.name} perimeter must be positive`);
      const at: IHoldSurfaceGirthsLevelResult | null = level(ring);
      if (at === null || Math.abs(Math.abs(at.turn) - 1) > 1e-9)
        throw new Error(
          `ring ${ring.name} must run once round one sweep at one u to hold a perimeter`,
        );
      const members: number[] = props.rings[ring.name]!;
      const m: number = members.length;
      const across: Int32Array = new Int32Array(2 * m);
      members.forEach((v: number, k: number): void => {
        const before: number = members[(k + m - 1) % m]!;
        const after: number = members[(k + 1) % m]!;
        if (
          !regular(v) ||
          !neighbours[v]!.has(before) ||
          !neighbours[v]!.has(after) ||
          together.has(`${before},${after}`)
        )
          throw new Error(
            `ring ${ring.name} runs through vertex ${v}, which is not a regular interior vertex of a straight row`,
          );
        const others: number[] = [...neighbours[v]!].filter(
          (w: number): boolean => w !== before && w !== after,
        );
        for (const w of others)
          if (!regular(w))
            throw new Error(
              `ring ${ring.name} runs beside vertex ${w}, which is not a regular interior vertex`,
            );
        across[2 * k] = others[0]!;
        across[2 * k + 1] = others[1]!;
      });
      return {
        name: ring.name,
        sweep: at.sweep,
        u: at.u,
        perimeter,
        members,
        across,
        controls: new Float64Array(3 * m),
        value: 1,
      };
    },
  );

  // anchors: the other rings that run round a girth's sweep at one u
  const anchors: Map<string, number[]> = new Map();
  for (const ring of props.network.rings ?? []) {
    if (ring.hold?.type === "perimeter") continue;
    const at: IHoldSurfaceGirthsLevelResult | null = level(ring);
    if (
      at !== null &&
      girths.some((g: IGirth): boolean => g.sweep === at.sweep)
    )
      anchors.set(at.sweep, [...(anchors.get(at.sweep) ?? []), at.u]);
  }
  const sweeps: string[] = [
    ...new Set(girths.map((g: IGirth): string => g.sweep)),
  ];
  interface IGirthProfile {
    sweep: string;
    knots: number[];
    sources: (IGirth | undefined)[];
  }
  const profiles: IGirthProfile[] = sweeps.map(
    (sweep: string): IGirthProfile => {
      const entries: [number, IGirth | undefined][] = [
        ...(anchors.get(sweep) ?? []).map(
          (u: number): [number, undefined] => [u, undefined],
        ),
        ...girths
          .filter((g: IGirth): boolean => g.sweep === sweep)
          .map((g: IGirth): [number, IGirth] => [g.u, g]),
      ];
      if (new Set(entries.map(([u]): number => u)).size !== entries.length)
        throw new Error(`two rings of sweep ${sweep} share one u`);
      entries.sort(([a], [b]): number => a - b);
      return {
        sweep,
        knots: entries.map(([u]): number => u),
        sources: entries.map(([, source]): IGirth | undefined => source),
      };
    },
  );

  const quadrature: [number, number[]][] = GAUSS_LEGENDRE_FIVE.map(
    ([t, w]): [number, number[]] => [w, periodicBSplineWeights(t, 1)],
  );

  // the limit perimeter along a girth ring: the periodic cubic B-spline of the row-averaged controls
  function measure(g: IGirth): number {
    const m: number = g.members.length;
    const q: Float64Array = g.controls;
    g.members.forEach((v: number, k: number): void => {
      const a: number = g.across[2 * k]!;
      const b: number = g.across[2 * k + 1]!;
      for (let c: number = 0; c < 3; ++c)
        q[3 * k + c] =
          (props.positions[3 * a + c]! +
            4 * props.positions[3 * v + c]! +
            props.positions[3 * b + c]!) /
          6;
    });
    let length: number = 0;
    for (let k: number = 0; k < m; ++k)
      for (const [w, derivatives] of quadrature) {
        let dx: number = 0;
        let dy: number = 0;
        let dz: number = 0;
        derivatives.forEach((d: number, j: number): void => {
          const i: number = 3 * ((k - 1 + j + m) % m);
          dx += d * q[i]!;
          dy += d * q[i + 1]!;
          dz += d * q[i + 2]!;
        });
        length += w * Math.hypot(dx, dy, dz);
      }
    return length;
  }

  // Broyden's method on the residuals F(g) = measured - declared over the girth values g
  const n: number = girths.length;
  const jacobian: Float64Array = new Float64Array(n * n);
  const residual: Float64Array = new Float64Array(n);
  const previous: Float64Array = new Float64Array(n);
  const step: Float64Array = new Float64Array(n);
  // Broyden's method ends a linear system of n equations within 2n steps, so
  // 2n steps that do not even halve the largest error do not converge.
  let mark: number = Infinity;
  let since: number = 0;
  for (let iteration: number = 0; ; ++iteration) {
    for (const { sweep, knots, sources } of profiles)
      props.sweepRig(sweep).girth(
        interpolateSpline({
          knots,
          values: sources.map(
            (g: IGirth | undefined): number => g?.value ?? 1,
          ),
        }),
      );
    props.rest(props.positions);
    let worst: number = 0;
    girths.forEach((g: IGirth, i: number): void => {
      const measured: number = measure(g);
      if (measured <= 0 || overflowsBinary64(measured))
        throw new Error(
          `ring ${g.name} measured perimeter is not positive or overflows`,
        );
      worst = Math.max(worst, Math.abs(measured - g.perimeter) / g.perimeter);
      previous[i] = residual[i]!;
      residual[i] = measured - g.perimeter;
      if (iteration === 0) jacobian[i * n + i] = measured / g.value;
    });
    if (worst <= HOLD_SURFACE_GIRTHS_TOLERANCE) return;
    if (worst <= mark / 2) {
      mark = worst;
      since = 0;
    } else if (++since > 2 * n)
      throw new Error(
        `girth rings ${girths.map((g: IGirth): string => g.name).join(", ")} did not converge`,
      );
    if (iteration !== 0) {
      // the rank-one update that makes the Jacobian map the last step onto the last change of the residuals
      let length: number = 0;
      for (let j: number = 0; j < n; ++j) length += step[j]! * step[j]!;
      if (length <= 0 || overflowsBinary64(length))
        throw new Error("girth rings made no progress");
      for (let i: number = 0; i < n; ++i) {
        let miss: number = residual[i]! - previous[i]!;
        for (let j: number = 0; j < n; ++j)
          miss -= jacobian[i * n + j]! * step[j]!;
        for (let j: number = 0; j < n; ++j)
          jacobian[i * n + j]! += (miss * step[j]!) / length;
      }
    }
    solveGirthRingSystem(jacobian, residual, step, n);
    // A quasi-Newton step of finite residuals can overflow binary64.
    if (step.some(overflowsBinary64))
      throw new Error("girth ring solve step overflows");
    let scale: number = 1;
    while (
      girths.some((g: IGirth, i: number): boolean => {
        const candidate: number = g.value - scale * step[i]!;
        return candidate <= 0 || overflowsBinary64(candidate);
      })
    ) {
      scale /= 2;
      if (scale === 0)
        throw new Error(
          "girth rings cannot take a positive representable step",
        );
    }
    if (
      girths.every(
        (g: IGirth, i: number): boolean =>
          g.value - scale * step[i]! === g.value,
      )
    )
      throw new Error("girth rings made no representable progress");
    girths.forEach((g: IGirth, i: number): void => {
      step[i] = -scale * step[i]!;
      g.value += step[i]!;
    });
  }
}
