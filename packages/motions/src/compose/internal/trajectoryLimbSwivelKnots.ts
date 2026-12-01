import { AutoMovieEngineSwivelArcs } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelArcs,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import type { ITrajectoryLimbSwivelKnotsSwivelKnot } from "./ITrajectoryLimbSwivelKnotsSwivelKnot";
import type { ITrajectoryLimbSwivelKnotsRate } from "./ITrajectoryLimbSwivelKnotsRate";
import type { TrajectoryLimbSwivelKnotsRates } from "./TrajectoryLimbSwivelKnotsRates";
import type { IHumanMinimumJerkSplineDerivatives } from "../../posture/internal/IHumanMinimumJerkSplineDerivatives";
import { prepareHumanMinimumJerkSplineQuintic } from "../../posture/internal/humanMinimumJerkSplineQuintic";
import { humanMinimumJerkSplineDerivatives } from "../../posture/internal/humanMinimumJerkSplineDerivatives";

/*
 * The knots of a swivel trajectory (`trajectoryLimbSwivels.swivels`): the limbs'
 * swivels and branches fitted at its seconds and the seeds a second between two
 * knots takes.
 */

/*
 * Each knot's limb rates on the minimum-jerk path through the knots (Flash
 * and Hogan 1985, J Neurosci 5:1688, `HumanMinimumJerkSpline`): for each
 * limb, every run of consecutive knots that fit it on one branch is one path,
 * a quintic between each two knots whose position, velocity and acceleration
 * (and jerk and snap) carry across each interior knot, at rest at the run's
 * two ends, the model's boundary conditions. The swivel is unwrapped along
 * the run, each step its shortest turn; the forearm's twist is a second
 * coordinate of a run whose every knot gives one. Prepared once over all the
 * knots.
 * Parameter knots: The knots, in order.
 * Parameter limbs: The traced limbs.
 * Returns: Each knot's rates, in the knots' order.
 */
export function trajectoryLimbSwivelKnotsRates(
  knots: readonly ITrajectoryLimbSwivelKnotsSwivelKnot[],
  limbs: readonly AutoMovieHumanLimb[],
): TrajectoryLimbSwivelKnotsRates[] {
  const out: Partial<
    Record<AutoMovieHumanLimb, ITrajectoryLimbSwivelKnotsRate>
  >[] = knots.map(() => ({}));
  for (const limb of limbs) {
    let first: number = 0;
    while (first < knots.length) {
      const start: IAutoMovieSwivelSeed | undefined =
        knots[first]!.seeds[limb];
      if (start === undefined) {
        ++first;
        continue;
      }
      // The run: the knots after `first` that fit the limb on its branch.
      let last: number = first;
      while (last + 1 < knots.length) {
        const next: IAutoMovieSwivelSeed | undefined =
          knots[last + 1]!.seeds[limb];
        if (next === undefined || next.branch !== start.branch) break;
        ++last;
      }
      const run: readonly ITrajectoryLimbSwivelKnotsSwivelKnot[] = knots.slice(first, last + 1);
      const twisted: boolean = run.every(
        (k: ITrajectoryLimbSwivelKnotsSwivelKnot): boolean => k.seeds[limb]!.twist !== undefined,
      );
      const values: number[][] = [];
      for (const k of run) {
        const seed: IAutoMovieSwivelSeed = k.seeds[limb]!;
        const before: number[] | undefined = values.at(-1);
        const turn: number =
          before === undefined ? 0 : seed.swivel - before[0]!;
        const swivel: number =
          before === undefined
            ? seed.swivel
            : before[0]! + turn - 360 * Math.round(turn / 360);
        values.push(twisted ? [swivel, seed.twist!] : [swivel]);
      }
      const derived: IHumanMinimumJerkSplineDerivatives =
        humanMinimumJerkSplineDerivatives(
          run.map((k: ITrajectoryLimbSwivelKnotsSwivelKnot): number => k.seconds),
          values,
        );
      values.forEach((value: number[], i: number): void => {
        out[first + i]![limb] = {
          values: value,
          velocities: derived.velocities[i]!,
          accelerations: derived.accelerations[i]!,
        };
      });
      first = last + 1;
    }
  }
  return out;
}

/*
 * The seeds a second between two knots takes: each limb both knots fit on one
 * branch on the minimum-jerk path through its run (`rates`), the quintic
 * Hermite of the two knots' values, velocities and accelerations
 * (`humanMinimumJerkSplineQuintic`), so the trajectory's value, velocity and
 * acceleration at a knot equal its limits from either side; a limb whose
 * branch changes or whose goal ends inside the interval at the earlier knot's
 * seed; and a limb whose goal begins inside it (the plan writes it none at
 * the earlier knot) at the later knot's, the arm its goal starts from there.
 * At the later knot the fitted seeds are exact, including a limb's absence.
 * Parameter a: The earlier knot.
 * Parameter b: The later knot.
 * Parameter from: The earlier knot's rates.
 * Parameter to: The later knot's rates.
 * Returns: Each limb's seed at a second from the plan's start.
 */
export function prepareTrajectoryLimbSwivelKnotsBetween(
  a: ITrajectoryLimbSwivelKnotsSwivelKnot,
  b: ITrajectoryLimbSwivelKnotsSwivelKnot,
  from: TrajectoryLimbSwivelKnotsRates,
  to: TrajectoryLimbSwivelKnotsRates,
): (
  t: number,
) => Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>> {
  const start: number = a.seconds;
  const end: number = b.seconds;
  const h: number = end - start;
  const seeds: ITrajectoryLimbSwivelKnotsSwivelKnot["seeds"] = b.seeds;
  const begun: readonly AutoMovieHumanLimb[] = HUMAN_POSTURE_LIMBS.filter(
    (limb: AutoMovieHumanLimb): boolean =>
      a.seeds[limb] === undefined && a.held?.includes(limb) === false,
  );
  const pieces: readonly IPiece[] = HUMAN_POSTURE_LIMBS.flatMap(
    (limb: AutoMovieHumanLimb): IPiece[] => {
      const seed: IAutoMovieSwivelSeed | undefined = a.seeds[limb];
      const next: IAutoMovieSwivelSeed | undefined = b.seeds[limb];
      // A limb whose goal begins inside the interval takes the later knot's
      // placement.
      if (seed === undefined)
        return next !== undefined && begun.includes(limb)
          ? [{ limb, seed: (): IAutoMovieSwivelSeed => next, begins: true }]
          : [];
      const p: ITrajectoryLimbSwivelKnotsRate | undefined = from[limb];
      const q: ITrajectoryLimbSwivelKnotsRate | undefined = to[limb];
      return [
        {
          limb,
          seed:
            next === undefined ||
            next.branch !== seed.branch ||
            p === undefined ||
            q === undefined
              ? (): IAutoMovieSwivelSeed => seed
              : prepareSeed(seed, next, p, q, h),
          begins: false,
        },
      ];
    },
  );
  const ordered: readonly IPiece[] = [
    ...pieces.filter(({ begins }: IPiece): boolean => !begins),
    ...pieces.filter(({ begins }: IPiece): boolean => begins),
  ];
  return (
    t: number,
  ): Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>> => {
    if (t >= end) return seeds;
    const u: number = h > 0 ? Math.min(1, Math.max(0, (t - start) / h)) : 0;
    const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>> = {};
    for (const { limb, seed } of ordered) out[limb] = seed(u);
    return out;
  };
}

/*
 * One limb's seed over an interval.
 */
interface IPiece {
  /*
   * The limb.
   */
  limb: AutoMovieHumanLimb;

  /*
   * Its seed at a ratio of the interval.
   */
  seed: (u: number) => IAutoMovieSwivelSeed;

  /*
   * Whether its goal begins inside the interval.
   */
  begins: boolean;
}

/*
 * A limb's seed between two knots that fit it on one branch.
 */
function prepareSeed(
  seed: IAutoMovieSwivelSeed,
  next: IAutoMovieSwivelSeed,
  p: ITrajectoryLimbSwivelKnotsRate,
  q: ITrajectoryLimbSwivelKnotsRate,
  h: number,
): (u: number) => IAutoMovieSwivelSeed {
  const path: (u: number) => number[] = prepareHumanMinimumJerkSplineQuintic(
    p.values,
    q.values,
    p.velocities,
    q.velocities,
    p.accelerations,
    q.accelerations,
    h,
  );
  const earlier: IAutoMovieSwivelArcs.IArc | undefined = seed.feasible;
  const later: IAutoMovieSwivelArcs.IArc | undefined = next.feasible;
  return (u: number): IAutoMovieSwivelSeed => {
    const at: number[] = path(u);
    // When both proximal intervals contain the interpolated swivel, carry
    // the earlier interval in that swivel's turn.
    const feasible: IAutoMovieSwivelArcs.IArc | null =
      earlier !== undefined &&
      later !== undefined &&
      AutoMovieEngineSwivelArcs.holding([later], at[0]!) !== null
        ? AutoMovieEngineSwivelArcs.holding([earlier], at[0]!)
        : null;
    return {
      swivel: at[0]!,
      branch: seed.branch,
      ...(at.length > 1 ? { twist: at[1]! } : {}),
      ...(feasible === null ? {} : { feasible }),
    };
  };
}
