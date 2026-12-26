import type {
  IAutoMovieGeometryError,
  IAutoMovieSurfaceNetwork,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IAutoMovieHoldSurfaceGirths } from "../../geometry/surface/IAutoMovieHoldSurfaceGirths";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { solveFlatDenseSystem } from "../dense-linear-algebra/solveFlatDenseSystem";
import { missGeometry } from "../geometry-result/missGeometry";
import { interpolateMonotone } from "../mesh-sweep/interpolateMonotone";
import { periodicBSplineWeights } from "../periodic-bspline/periodicBSplineWeights";
import { GAUSS_LEGENDRE_FIVE } from "./GAUSS_LEGENDRE_FIVE";
import { HOLD_SURFACE_GIRTHS_TOLERANCE } from "./HOLD_SURFACE_GIRTHS_TOLERANCE";
import type { IHoldSurfaceGirthsLevelResult } from "./IHoldSurfaceGirthsLevelResult";

/**
 * Solve radial factors for declared Catmull-Clark limit perimeters.
 *
 * A ring that cannot hold a perimeter keeps the one that its sweep gives. Where the
 * solve does not reach all perimeters, the factors that came nearest stay.
 *
 * @returns One finding for each ring whose perimeter is not as declared.
 */
export function holdSurfaceGirths(
  props: IAutoMovieHoldSurfaceGirths.IProps,
): IAutoMovieGeometryError[] {
  const declared: [IAutoMovieSurfaceNetwork.IRing, number][] = (
    props.network.rings ?? []
  ).flatMap(
    (
      ring: IAutoMovieSurfaceNetwork.IRing,
    ): [IAutoMovieSurfaceNetwork.IRing, number][] =>
      ring.hold?.type === "perimeter" ? [[ring, ring.hold.perimeter]] : [],
  );
  if (declared.length === 0) return [];
  const missed: IAutoMovieGeometryError[] = [];
  function miss(name: string, value: unknown, reason: string): void {
    missed.push(missGeometry("construction", reason, {
      path: `network.rings.${name}.hold.perimeter`,
      value,
      expected: "A closed ring round one sweep whose limit has the declared perimeter.",
      fix: "Change the perimeter or the ring, or leave its perimeter free.",
    }));
  }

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
  const girths: IGirth[] = declared.flatMap(
    ([ring, perimeter]: [IAutoMovieSurfaceNetwork.IRing, number]): IGirth[] => {
      if (!Number.isFinite(perimeter) || perimeter <= 0) {
        miss(ring.name, perimeter, `ring ${ring.name} perimeter must be positive`);
        return [];
      }
      const at: IHoldSurfaceGirthsLevelResult | null = level(ring);
      if (at === null || Math.abs(Math.abs(at.turn) - 1) > 1e-9) {
        miss(ring.name, perimeter, `ring ${ring.name} must run once round one sweep at one u to hold a perimeter`);
        return [];
      }
      const members: number[] = props.rings[ring.name]!;
      const m: number = members.length;
      const across: Int32Array = new Int32Array(2 * m);
      for (const [k, v] of members.entries()) {
        const before: number = members[(k + m - 1) % m]!;
        const after: number = members[(k + 1) % m]!;
        if (
          !regular(v) ||
          !neighbours[v]!.has(before) ||
          !neighbours[v]!.has(after) ||
          together.has(`${before},${after}`)
        ) {
          miss(ring.name, perimeter, `ring ${ring.name} runs through vertex ${v}, which is not a regular interior vertex of a straight row`);
          return [];
        }
        const others: number[] = [...neighbours[v]!].filter(
          (w: number): boolean => w !== before && w !== after,
        );
        const beside: number | undefined = others.find((w: number): boolean => !regular(w));
        if (beside !== undefined) {
          miss(ring.name, perimeter, `ring ${ring.name} runs beside vertex ${beside}, which is not a regular interior vertex`);
          return [];
        }
        across[2 * k] = others[0]!;
        across[2 * k + 1] = others[1]!;
      }
      return [{
        name: ring.name,
        sweep: at.sweep,
        u: at.u,
        perimeter,
        members,
        across,
        controls: new Float64Array(3 * m),
        value: 1,
      }];
    },
  ).filter((g: IGirth, _: number, all: IGirth[]): boolean => {
    const first: IGirth = all.find((o: IGirth): boolean => o.sweep === g.sweep && o.u === g.u)!;
    if (first === g) return true;
    if (first.perimeter !== g.perimeter)
      miss(g.name, g.perimeter, `rings ${first.name} and ${g.name} of sweep ${g.sweep} share one u and state two perimeters; ${first.name} is held`);
    return false;
  });
  if (girths.length === 0) return missed;

  // anchors: the other rings that run round a girth's sweep at one u, away from the held ones
  const anchors: Map<string, Set<number>> = new Map();
  for (const ring of props.network.rings ?? []) {
    if (ring.hold?.type === "perimeter") continue;
    const at: IHoldSurfaceGirthsLevelResult | null = level(ring);
    if (
      at !== null &&
      girths.some((g: IGirth): boolean => g.sweep === at.sweep) &&
      !girths.some((g: IGirth): boolean => g.sweep === at.sweep && g.u === at.u)
    )
      anchors.set(at.sweep, (anchors.get(at.sweep) ?? new Set<number>()).add(at.u));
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
        ...[...(anchors.get(sweep) ?? [])].map(
          (u: number): [number, undefined] => [u, undefined],
        ),
        ...girths
          .filter((g: IGirth): boolean => g.sweep === sweep)
          .map((g: IGirth): [number, IGirth] => [g.u, g]),
      ];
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
        length += w * hypotBinary64(dx, dy, dz);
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
  let best: { readonly worst: number; readonly values: readonly number[]; readonly lengths: readonly number[] } | null = null;
  // Lay the network at rest with the present factors.
  function lay(): void {
    for (const { sweep, knots, sources } of profiles)
      props.sweepRig(sweep).girth(
        interpolateMonotone({
          knots,
          values: sources.map(
            (g: IGirth | undefined): number => g?.value ?? 1,
          ),
        }),
      );
    props.rest(props.positions);
  }
  // Return to the factors that came nearest, and name what each ring misses.
  function nearest(
    found: NonNullable<typeof best>,
    why: string,
  ): IAutoMovieGeometryError[] {
    girths.forEach((g: IGirth, i: number): void => {
      g.value = found.values[i]!;
    });
    lay();
    girths.forEach((g: IGirth, i: number): void => {
      const length: number = found.lengths[i]!;
      if (
        !(Math.abs(length - g.perimeter) <= HOLD_SURFACE_GIRTHS_TOLERANCE * g.perimeter)
      )
        miss(g.name, length, `ring ${g.name} has a perimeter of ${length} m and not of ${g.perimeter} m: ${why}`);
    });
    return missed;
  }
  for (let iteration: number = 0;; ++iteration) {
    try {
      lay();
    } catch (error) {
      if (best === null) throw error;
      return nearest(
        best,
        error instanceof Error ? error.message : String(error),
      );
    }
    const values: number[] = girths.map((g: IGirth): number => g.value);
    const lengths: number[] = girths.map(measure);
    const unread: number = lengths.findIndex(
      (length: number): boolean => length <= 0 || overflowsBinary64(length),
    );
    if (unread >= 0)
      return nearest(best ?? { worst: Infinity, values, lengths },
        `ring ${girths[unread]!.name} measured perimeter is not positive or overflows`);
    let worst: number = 0;
    girths.forEach((g: IGirth, i: number): void => {
      const measured: number = lengths[i]!;
      worst = Math.max(worst, Math.abs(measured - g.perimeter) / g.perimeter);
      previous[i] = residual[i]!;
      residual[i] = measured - g.perimeter;
      if (iteration === 0) jacobian[i * n + i] = measured / g.value;
    });
    if (worst <= HOLD_SURFACE_GIRTHS_TOLERANCE) return missed;
    if (best === null || worst < best.worst) best = { worst, values, lengths };
    if (worst <= mark / 2) {
      mark = worst;
      since = 0;
    } else if (++since > 2 * n)
      return nearest(best, "the common solve of the rings did not converge");
    if (iteration !== 0) {
      // the rank-one update that makes the Jacobian map the last step onto the last change of the residuals
      let length: number = 0;
      for (let j: number = 0; j < n; ++j) length += step[j]! * step[j]!;
      if (length <= 0 || overflowsBinary64(length))
        return nearest(best, "the common solve of the rings made no progress");
      for (let i: number = 0; i < n; ++i) {
        let miss: number = residual[i]! - previous[i]!;
        for (let j: number = 0; j < n; ++j)
          miss -= jacobian[i * n + j]! * step[j]!;
        for (let j: number = 0; j < n; ++j)
          jacobian[i * n + j]! += (miss * step[j]!) / length;
      }
    }
    const system: Float64Array = new Float64Array(n * (n + 1));
    for (let i: number = 0; i < n; ++i) {
      system.set(jacobian.subarray(i * n, (i + 1) * n), i * (n + 1));
      system[i * (n + 1) + n] = residual[i]!;
    }
    const solved: Float64Array | null = solveFlatDenseSystem(system, n);
    if (solved === null) return nearest(best, "the rings are not independent");
    step.set(solved);
    // A quasi-Newton step of finite residuals can overflow binary64.
    if (step.some(overflowsBinary64))
      return nearest(best, "a step of the common solve overflows");
    let scale: number = 1;
    while (
      girths.some((g: IGirth, i: number): boolean => {
        const candidate: number = g.value - scale * step[i]!;
        return candidate <= 0 || overflowsBinary64(candidate);
      })
    ) {
      scale /= 2;
      if (scale === 0)
        return nearest(best, "no positive step of the common solve is representable");
    }
    if (
      girths.every(
        (g: IGirth, i: number): boolean =>
          g.value - scale * step[i]! === g.value,
      )
    )
      return nearest(best, "the common solve made no representable progress");
    girths.forEach((g: IGirth, i: number): void => {
      step[i] = -scale * step[i]!;
      g.value += step[i]!;
    });
  }
}
