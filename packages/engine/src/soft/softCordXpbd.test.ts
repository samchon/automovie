import type { IAutoMovieSoftBodyDomain, IAutoMovieSoftBodyState } from "@automovie/interface";

import { softPanel } from "../../../../tooling/test-runner/src/support/engine/softPanel";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";

/** Standard gravity, m/s^2 (CGPM 1901). */
const G: number = 9.80665;

/** #3450's sag bound: 2 % of the sag. */
const SAG: number = 0.02;

/** A straight cord of `links` segments and `length` metres along +x, its ends free, at 240 Hz. */
function cord(links: number, length: number, overrides: Partial<IAutoMovieSoftBodyDomain>): IAutoMovieSoftBodyDomain {
  return softPanel({
    columns: 1,
    rows: links + 1,
    spacing: { u: 0, v: length / links },
    axisV: { x: 1, y: 0, z: 0 },
    overrides: {
      id: "cord",
      solver: {
        fixedStepDuration: 1 / 240,
        gravity: { x: 0, y: -G, z: 0 },
        drag: 4,
        iterations: 16,
        stiffness: { structural: 1, shear: 1, bend: 0 },
        compliance: { structural: 0, shear: 0, bend: 1e3 },
        referenceSpeed: 4,
        maxSteps: 2_400,
      },
      ...overrides,
    },
  });
}

/** Solve a domain to a step through the core solver. */
function solve(domain: IAutoMovieSoftBodyDomain, step: number = domain.solver.maxSteps): IAutoMovieSoftBodyState {
  return AutoMovieEngineSoftBody.prepareSimulateSoftBodyCore(domain, null)(step, null);
}

/** The anchors' height less the lowest particle's. */
function sag(state: IAutoMovieSoftBodyState, top: number): number {
  let low: number = Infinity;
  for (let i: number = 1; i < state.positions.length; i += 3) low = Math.min(low, state.positions[i]!);
  return top - low;
}

/** Bisect a monotone predicate's threshold geometrically on [1e-6, 1e6]. */
function bisect(below: (a: number) => boolean): number {
  let lo: number = 1e-6;
  let hi: number = 1e6;
  for (let k: number = 0; k < 200; ++k) {
    const a: number = Math.sqrt(lo * hi);
    if (below(a)) lo = a;
    else hi = a;
  }
  return Math.sqrt(lo * hi);
}

/** The sag of a continuous inextensible catenary of length l between points s apart: l = 2a sinh(s/2a). */
function catenary(l: number, s: number): number {
  const a: number = bisect((a) => 2 * a * Math.sinh(s / (2 * a)) > l);
  return a * (Math.cosh(s / (2 * a)) - 1);
}

/**
 * The sag of an even chain of equal rigid links with joint weights, as the
 * solver models a cord: link i rises at tan = (links/2 - i - 1/2) / (H/w),
 * H/w found by bisection on the span.
 */
function chain(links: number, l: number, s: number): number {
  const link: number = l / links;
  const slopes = (a: number): number[] => Array.from({ length: links }, (_, i: number): number => (links / 2 - i - 1 / 2) / a);
  const a: number = bisect((a) => slopes(a).reduce((sum, t) => sum + link / Math.hypot(1, t), 0) < s);
  return slopes(a)
    .slice(0, links / 2)
    .reduce((sum, t) => sum + (link * t) / Math.hypot(1, t), 0);
}

/** The least distance between segments i and j by Ericson's clamped closed form (RTCD 5.1.9). */
function segments(p: ArrayLike<number>, i: number, j: number): number {
  const v = (k: number): number[] => [p[k * 3]!, p[k * 3 + 1]!, p[k * 3 + 2]!];
  const [a0, a1, b0, b1] = [v(i), v(i + 1), v(j), v(j + 1)] as [number[], number[], number[], number[]];
  const d1: number[] = a1.map((x, k) => x - a0[k]!);
  const d2: number[] = b1.map((x, k) => x - b0[k]!);
  const r: number[] = a0.map((x, k) => x - b0[k]!);
  const dot = (u: number[], w: number[]): number => u[0]! * w[0]! + u[1]! * w[1]! + u[2]! * w[2]!;
  const clamp = (x: number): number => Math.max(0, Math.min(1, x));
  const [a, e, f, c, b] = [dot(d1, d1), dot(d2, d2), dot(d2, r), dot(d1, r), dot(d1, d2)];
  const denom: number = a * e - b * b;
  let s: number = denom !== 0 ? clamp((b * f - c * e) / denom) : 0;
  let t: number = (b * s + f) / e;
  if (t < 0) {
    t = 0;
    s = clamp(-c / a);
  } else if (t > 1) {
    t = 1;
    s = clamp((b - c) / a);
  }
  return Math.hypot(...[0, 1, 2].map((k) => a0[k]! + d1[k]! * s - (b0[k]! + d2[k]! * t)));
}

describe("AutoMovieEngineSoftBody XPBD cord", () => {
  const LINKS: number = 40;
  const SPAN: number = 0.8;
  // A 1 m, 40-link cord hung between anchors 0.8 m apart.
  const HUNG: IAutoMovieSoftBodyDomain = cord(LINKS, 1, {
    anchors: [
      { id: "a", particle: 0, position: { x: -SPAN / 2, y: 1, z: 0 } },
      { id: "b", particle: LINKS, position: { x: SPAN / 2, y: 1, z: 0 } },
    ],
  });

  it("converges to the chain equilibrium as the step squared and matches the catenary within 2 %", () => {
    // A zero-compliance chain keeps a residual stretch falling with dt^2
    // (Macklin et al. 2019), so Richardson extrapolation gives the converged sag.
    const solved = (refine: number): number =>
      sag(
        solve(
          {
            ...HUNG,
            solver: {
              ...HUNG.solver,
              fixedStepDuration: HUNG.solver.fixedStepDuration / refine,
              maxSteps: HUNG.solver.maxSteps * refine,
            },
          },
          HUNG.solver.maxSteps * refine,
        ),
        1,
      );
    const coarse: number = solved(1);
    const fine: number = solved(2);
    const converged: number = (4 * fine - coarse) / 3;
    const discrete: number = chain(LINKS, 1, SPAN);
    const expected: number = catenary(1, SPAN);
    assert.ok(Math.abs(discrete - expected) <= SAG * expected, "the chain is the catenary");
    assert.ok(Math.abs(converged - expected) <= SAG * expected, "the converged solve is the catenary");
    assert.ok(Math.abs(converged - discrete) < Math.abs(fine - discrete));
    assert.ok(Math.abs(fine - discrete) < Math.abs(coarse - discrete));
  });

  it("sags an elastic cord independently of the sweep count (Macklin, Mueller and Chentanez 2016, 4)", () => {
    const elastic = (iterations: number): number =>
      sag(solve({ ...HUNG, solver: { ...HUNG.solver, iterations, compliance: { structural: 1e-3, shear: 0, bend: 1e3 } } }), 1);
    const many: number = elastic(16);
    assert.ok(Math.abs(elastic(4) - many) <= SAG * many);
  });

  // A 60-segment coil of radius-0.01 cord dropped on the floor.
  const TURNS: number = 60;
  const RADIUS: number = 0.01;
  const COIL: IAutoMovieSoftBodyDomain = (() => {
    const rest: number[] = [];
    for (let k: number = 0; k <= TURNS; ++k) {
      const angle: number = (k / 12) * 2 * Math.PI;
      rest.push(0.05 * Math.cos(angle), 0.2 + k * 0.0012, 0.05 * Math.sin(angle));
    }
    const base = cord(TURNS, 1, {});
    return {
      ...base,
      id: "coil",
      rest,
      mass: new Array(TURNS + 1).fill(0.01),
      colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 }],
      selfCollision: true,
      contact: { thickness: RADIUS, friction: 0.3 },
      solver: { ...base.solver, referenceSpeed: 2, maxSteps: 480 },
    };
  })();

  it("keeps a dropped coil's non-adjacent segments a cord diameter apart less one step's travel", () => {
    let least: number = Infinity;
    AutoMovieEngineSoftBody.prepareSimulateSoftBodyCore(COIL, null)(COIL.solver.maxSteps, null, {
      step: (_step: number, positions: Float64Array): void => {
        for (let i: number = 0; i < TURNS; ++i)
          for (let j: number = i + 2; j < TURNS; ++j) least = Math.min(least, segments(positions, i, j));
      },
    });
    assert.ok(least >= 2 * RADIUS - COIL.solver.fixedStepDuration * COIL.solver.referenceSpeed);
  });

  it("holds over a bar below the capstan bound exp(mu pi) and slides above it", () => {
    const bar: number = 0.1;
    const half: number = 20;
    const drape: number[] = [];
    for (let k: number = 0; k <= 2 * half; ++k) {
      const u: number = (k / (2 * half)) * Math.PI;
      drape.push(-(bar + RADIUS) * Math.cos(u), (bar + RADIUS) * Math.sin(u) + 1, 0);
    }
    const slid = (ratio: number, mu: number): number => {
      const mass: number[] = new Array(2 * half + 1).fill(0.002);
      mass[0] = 0.05 * ratio;
      mass[2 * half] = 0.05;
      const base = cord(2 * half, 1, {});
      const end = solve(
        {
          ...base,
          id: "capstan",
          rest: drape,
          mass,
          colliders: [{ kind: "sphere", id: "bar", center: { x: 0, y: 1, z: 0 }, radius: bar }],
          contact: { thickness: RADIUS, friction: mu },
          solver: { ...base.solver, maxSteps: 480 },
        },
        480,
      );
      // Slip lowers one end as far as it raises the other while settling lowers
      // both, so half the difference of the two drops is the slip alone.
      const last: number = 2 * half * 3 + 1;
      return (drape[1]! - end.positions[1]! - (drape[last]! - end.positions[last]!)) / 2;
    };
    const bound: number = Math.exp(0.3 * Math.PI);
    assert.ok(slid(0.8 * bound, 0.3) < RADIUS, "held under the bound");
    assert.ok(slid(1.5 * bound, 0.3) > 10 * RADIUS, "slides above the bound");
  });

  it("observes every step as the absolute seek gives it and budgets every non-adjacent segment pair", () => {
    const seen: Map<number, number[]> = new Map();
    AutoMovieEngineSoftBody.prepareSimulateSoftBodyCore(COIL, null)(120, null, {
      step: (step: number, positions: Float64Array): void => {
        if (step % 40 === 0) seen.set(step, Array.from(positions));
      },
    });
    for (const step of [40, 80, 120]) assert.deepEqual(solve(COIL, step).positions, seen.get(step));
    assert.equal(
      AutoMovieEngineSoftBody.softBodyBudget(COIL).worstCaseSelfContactPairs,
      (((TURNS - 1) * (TURNS - 2)) / 2) * COIL.solver.iterations * COIL.solver.maxSteps,
    );
  });
});
