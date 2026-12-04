import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { TRAJECTORY_SWIVEL_STRIDES_ACCEPT } from "../../compose/internal/TRAJECTORY_SWIVEL_STRIDES_ACCEPT";
import { trajectorySwivelStridesAfter } from "../../compose/internal/trajectorySwivelStridesAfter";
import type { IHumanLegSeeds } from "./IHumanLegSeeds";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";

/*
 * A plan's leg chain: the legs' seeds at knots on the plan's frame grid
 * (`HUMAN_ARM_TRAJECTORY_STEP`), the first knot fitted cold and each later one
 * continuing the knot before it, so each takes the closed-form root on the
 * branch the knot before chose and refines only where that root is illegal
 * (Tolani, Goswami and Badler 2000, section 3.2.4, the feasible swivel nearest
 * the desired one). Between two knots on one branch the swivel is joined by a
 * quintic carrying each knot's swivel, velocity and acceleration, the
 * minimum-jerk form of Flash and Hogan 1985; across a branch change, or where a
 * leg has no seed at one of the two, a second takes the knot at or before it.
 * Every knot is fitted here, in order, and a second only evaluates them.
 *
 * A knot stands at every grid frame only where the swivel needs it: a
 * predictor-corrector continuation with step-size control (Allgower and Georg
 * 1990, "Numerical Continuation Methods", sections 6.1 and 9.2). The knot a
 * stride of m frames ahead is fitted continuing the last knot across those m
 * frames and stands where every leg keeps its branch, lands inside that
 * bracket and misses the line through the last two knots by at most
 * `TRAJECTORY_SWIVEL_STRIDES_ACCEPT` (`trajectorySwivelStridesAfter`). A stride
 * ends before the first frame whose legs hold other goals than the last knot's,
 * and knots stand on the frames on either side of each of the plan's events and
 * contact boundaries, where a leg's goal may change.
 *
 * The knots are not shown: each leg's displayed fit is continued from its seed
 * within one swivel step, or takes the closed-form root nearest it where the
 * goal turns the foot.
 */
export function prepareHumanLegSeeds(
  body: IAutoMovieMotionHumanBody,
  plan: Pick<IHumanPlan, "end" | "events" | "contacts" | "posture">,
): (t: number) => IHumanLegSeeds {
  const step: number = HUMAN_ARM_TRAJECTORY_STEP;
  const fitted: ReturnType<typeof prepareFitted> = prepareFitted(body);
  const { end }: typeof plan = plan;
  const count: number = Math.floor(end / step + 1e-9) + 1;
  const times: readonly number[] = Array.from(
    { length: count },
    (_: unknown, k: number): number => Math.min(end, k * step),
  );
  const postures: readonly IAutoMovieMotionHumanPosture[] = times.map(
    (time: number): IAutoMovieMotionHumanPosture => plan.posture(time),
  );
  const stops: readonly number[] = boundaries(plan, step, count);
  const knots: IKnot[] = [
    { frame: 0, time: 0, seeds: fitted(postures[0]!, {}, 1) },
  ];
  let stride: number = 1;
  let refused: boolean = false;
  // The next frame a knot must stand at.
  let next: number = 0;
  while (knots.at(-1)!.frame < count - 1) {
    const last: IKnot = knots.at(-1)!;
    const prior: IKnot | undefined = knots.at(-2);
    const i: number = last.frame;
    while (next < stops.length && stops[next]! <= i) ++next;
    const limit: number = stops[next] ?? count - 1;
    let m: number = Math.max(
      1,
      Math.min(stride, Math.min(count - 1, limit) - i),
    );
    for (let f: number = i + 1; m >= 2 && f <= i + m; ++f)
      if (!alike(postures[f]!, postures[i]!)) m = Math.max(1, f - 1 - i);
    for (;;) {
      const j: number = i + m;
      const predicted: IHumanLegSeeds = predict(prior, last, j, step);
      const seeds: IHumanLegSeeds = fitted(postures[j]!, last.seeds, m);
      const error: number = missed(
        predicted,
        seeds,
        last.seeds,
        m,
        postures[i]!,
        postures[j]!,
      );
      if (m === 1 || error <= TRAJECTORY_SWIVEL_STRIDES_ACCEPT) {
        knots.push({
          frame: j,
          time: times[j]!,
          seeds,
        });
        stride = trajectorySwivelStridesAfter(m, error, refused);
        refused = false;
        break;
      }
      refused = true;
      m = trajectorySwivelStridesAfter(m, error, true);
    }
  }
  const segments: readonly ISegment[] = knots.map(
    (knot: IKnot, k: number): ISegment => prepareSegment(knots, knot, k),
  );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      knots.length,
      (index: number): number => knots[index]!.time,
    );
  return (t: number): IHumanLegSeeds => {
    const clamped: number = Math.min(end, Math.max(0, t));
    return segments[after(clamped) - 1]!(clamped);
  };
}

/*
 * The legs' seeds at a second from a knot to the next.
 */
type ISegment = (t: number) => IHumanLegSeeds;

/*
 * The legs' seeds from a knot to the next; the last knot's own after it.
 */
function prepareSegment(
  knots: readonly IKnot[],
  knot: IKnot,
  k: number,
): ISegment {
  const next: IKnot | undefined = knots[k + 1];
  if (next === undefined) return (): IHumanLegSeeds => knot.seeds;
  const h: number = next.time - knot.time;
  const left: ((u: number) => IAutoMovieSwivelSeed) | undefined = prepareJoin(
    knots,
    k,
    "leftLeg",
    h,
  );
  const right: ((u: number) => IAutoMovieSwivelSeed) | undefined = prepareJoin(
    knots,
    k,
    "rightLeg",
    h,
  );
  return (t: number): IHumanLegSeeds => {
    const u: number = (t - knot.time) / h;
    if (u <= 0) return knot.seeds;
    return {
      ...(left === undefined ? {} : { leftLeg: left(u) }),
      ...(right === undefined ? {} : { rightLeg: right(u) }),
    };
  };
}

/*
 * A leg's seed between two knots; none where it has no seed at the first.
 */
function prepareJoin(
  knots: readonly IKnot[],
  k: number,
  leg: Leg,
  h: number,
): ((u: number) => IAutoMovieSwivelSeed) | undefined {
  const seed: IAutoMovieSwivelSeed | undefined = knots[k]!.seeds[leg];
  if (seed === undefined) return undefined;
  const next: IAutoMovieSwivelSeed | undefined = knots[k + 1]!.seeds[leg];
  if (next === undefined || next.branch !== seed.branch)
    return (): IAutoMovieSwivelSeed => seed;
  const swivel: (u: number) => number = prepareQuintic(
    seed.swivel,
    rate(knots, k, leg),
    seed.swivel +
      AutoMovieEngineMath.shortestDegrees(next.swivel - seed.swivel),
    rate(knots, k + 1, leg),
    h,
  );
  const { aim }: IAutoMovieSwivelSeed = seed;
  const { aim: ahead }: IAutoMovieSwivelSeed = next;
  if (aim === undefined || ahead === undefined)
    return (u: number): IAutoMovieSwivelSeed => ({
      ...seed,
      swivel: swivel(u),
    });
  // The contact re-aim's start, linear between the knots: it only
  // starts the re-aim, whose tolerance decides the result.
  const dx: number = ahead.x - aim.x;
  const dy: number = ahead.y - aim.y;
  const dz: number = ahead.z - aim.z;
  return (u: number): IAutoMovieSwivelSeed => ({
    ...seed,
    swivel: swivel(u),
    aim: { x: aim.x + dx * u, y: aim.y + dy * u, z: aim.z + dz * u },
  });
}

/*
 * One leg.
 */
type Leg = keyof IHumanLegSeeds;

/*
 * The legs a chain fits.
 */
const LEGS: readonly Leg[] = ["leftLeg", "rightLeg"];

/*
 * A fitted knot: its grid frame, its second and its seeds.
 */
interface IKnot {
  frame: number;
  time: number;
  seeds: IHumanLegSeeds;
}

/*
 * A leg's swivel rates at a knot, degrees per second and per second squared;
 * zero where it has no seed.
 */
interface IRates {
  velocity: number;
  acceleration: number;
}

/*
 * The grid frames a knot must stand at: the first frame on or after, and the
 * last on or before, each of the plan's events and contact window boundaries
 * inside the plan, ascending, without the first frame.
 */
function boundaries(
  plan: Pick<IHumanPlan, "end" | "events" | "contacts">,
  step: number,
  count: number,
): number[] {
  return [
    ...plan.events.map((event: IAutoMovieMotionEvent): number => event.time),
    ...plan.contacts.flatMap(
      (window: IAutoMovieMotionHumanContactWindow): number[] => [
        window.start * plan.end,
        window.end * plan.end,
      ],
    ),
  ]
    .filter((time: number): boolean => time > 0 && time < plan.end)
    .flatMap((time: number): number[] => {
      const frame: number = time / step;
      return [
        Math.min(count - 1, Math.max(1, Math.floor(frame + 1e-9))),
        Math.min(count - 1, Math.max(1, Math.ceil(frame - 1e-9))),
      ];
    })
    .sort((a: number, b: number): number => a - b);
}

/*
 * Whether two postures give the same legs a goal.
 */
function alike(
  a: IAutoMovieMotionHumanPosture,
  b: IAutoMovieMotionHumanPosture,
): boolean {
  return (
    (a.limbs.leftLeg === undefined) === (b.limbs.leftLeg === undefined) &&
    (a.limbs.rightLeg === undefined) === (b.limbs.rightLeg === undefined)
  );
}

/*
 * One frame's leg seeds: the posture's leg goals alone, each fitted cold or
 * continuing a knot `steps` frames before.
 */
function prepareFitted(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  previous: IHumanLegSeeds,
  steps: number,
) => IHumanLegSeeds {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    previous: IHumanLegSeeds,
    steps: number,
  ): IHumanLegSeeds => {
    const { leftLeg, rightLeg }: IAutoMovieMotionHumanPosture["limbs"] =
      posture.limbs;
    if (leftLeg === undefined && rightLeg === undefined) return {};
    const { seeds }: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = resolve(
      {
        ...posture,
        limbs: {
          ...(leftLeg === undefined ? {} : { leftLeg }),
          ...(rightLeg === undefined ? {} : { rightLeg }),
        },
      },
      {
        near: {
          ...(previous.leftLeg === undefined
            ? {}
            : { leftLeg: continued(previous.leftLeg, steps) }),
          ...(previous.rightLeg === undefined
            ? {}
            : { rightLeg: continued(previous.rightLeg, steps) }),
        },
      },
    );
    return {
      ...(seeds.leftLeg === undefined || seeds.leftLeg === null
        ? {}
        : { leftLeg: seeds.leftLeg }),
      ...(seeds.rightLeg === undefined || seeds.rightLeg === null
        ? {}
        : { rightLeg: seeds.rightLeg }),
    };
  };
}

/*
 * A seed a fit continues from across `steps` frames.
 */
function continued(
  seed: IAutoMovieSwivelSeed,
  steps: number,
): IAutoMovieSwivelNear {
  return {
    ...seed,
    tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
    ...(steps === 1 ? {} : { steps }),
  };
}

/*
 * Each leg's swivel at frame `j` on the line through the last two knots on its
 * branch; the last knot's seed as it is where only one holds the leg.
 */
function predict(
  prior: IKnot | undefined,
  last: IKnot,
  j: number,
  step: number,
): IHumanLegSeeds {
  const out: IHumanLegSeeds = {};
  for (const leg of LEGS) {
    const seed: IAutoMovieSwivelSeed | undefined = last.seeds[leg];
    if (seed === undefined) continue;
    const before: IAutoMovieSwivelSeed | undefined = prior?.seeds[leg];
    out[leg] =
      prior === undefined ||
      before === undefined ||
      before.branch !== seed.branch
        ? seed
        : {
            ...seed,
            swivel:
              seed.swivel +
              (AutoMovieEngineMath.shortestDegrees(seed.swivel - before.swivel) *
                ((j - last.frame) * step)) /
                ((last.frame - prior.frame) * step),
          };
  }
  return out;
}

/*
 * How far a knot's swivels lie from their prediction, in degrees of
 * `TRAJECTORY_SWIVEL_STRIDES_ACCEPT`: each leg's miss scaled by that bound over
 * its own (`ROOTED` for a leg whose goal turns the foot at both ends of the
 * stride), the largest of the legs'; infinite where a leg appears, vanishes or
 * changes branch, or lands near the edge of the bracket its fit, continued
 * across `steps` frames, refines within, where the optimum may lie further off.
 */
function missed(
  predicted: IHumanLegSeeds,
  knot: IHumanLegSeeds,
  last: IHumanLegSeeds,
  steps: number,
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
): number {
  let worst: number = 0;
  for (const leg of LEGS) {
    const seed: IAutoMovieSwivelSeed | undefined = knot[leg];
    const expected: IAutoMovieSwivelSeed | undefined = predicted[leg];
    const before: IAutoMovieSwivelSeed | undefined = last[leg];
    if (seed === undefined && expected === undefined) continue;
    if (
      seed === undefined ||
      expected === undefined ||
      expected.branch !== seed.branch ||
      before === undefined ||
      Math.abs(AutoMovieEngineMath.shortestDegrees(seed.swivel - before.swivel)) >=
        AutoMovieEngineHingedArmSwivel.reach({ steps }) -
          2 * AutoMovieEngineHingedArmSwivel.RESOLUTION
    )
      return Infinity;
    const bound: number =
      from.limbs[leg]?.rotation !== undefined &&
      to.limbs[leg]?.rotation !== undefined
        ? ROOTED
        : TRAJECTORY_SWIVEL_STRIDES_ACCEPT;
    worst = Math.max(
      worst,
      (Math.abs(
        AutoMovieEngineMath.shortestDegrees(seed.swivel - expected.swivel),
      ) *
        TRAJECTORY_SWIVEL_STRIDES_ACCEPT) /
        bound,
    );
  }
  return worst;
}

/*
 * The largest miss of a kept stride for a leg whose goal turns the foot,
 * degrees. Such a leg's displayed fit takes the closed-form root of its ankle's
 * immobile axis nearest its seed, among the roots inside the bracket its
 * continuation refines within (one `STEP` either way): the seed selects the
 * root and does not place the leg. So a seed read between two knots need only
 * stay inside that bracket around the root, clear of its edge by the
 * refinement's resolution; a reading between a stride's ends misses the path by
 * under a quarter of the far knot's miss, so the far miss may reach four times
 * that clearance.
 */
const ROOTED: number =
  4 *
  (AutoMovieEngineHingedArmSwivel.STEP -
    2 * AutoMovieEngineHingedArmSwivel.RESOLUTION);

/*
 * A leg's swivel rates at a knot on its own branch, from its neighbours on the
 * same branch at their own seconds: velocity by the three-point difference on
 * unequal intervals (one-sided where a neighbour is missing) and acceleration
 * by the second divided difference where both are on it, none otherwise.
 */
function rate(knots: readonly IKnot[], k: number, leg: Leg): IRates {
  const knot: IKnot = knots[k]!;
  const seed: IAutoMovieSwivelSeed | undefined = knot.seeds[leg];
  if (seed === undefined) return { velocity: 0, acceleration: 0 };
  const earlier: IKnot | undefined = knots[k - 1];
  const later: IKnot | undefined = knots[k + 1];
  const h0: number | undefined =
    earlier === undefined ? undefined : knot.time - earlier.time;
  const h1: number | undefined =
    later === undefined ? undefined : later.time - knot.time;
  const before: IAutoMovieSwivelSeed | undefined = earlier?.seeds[leg];
  const after: IAutoMovieSwivelSeed | undefined = later?.seeds[leg];
  const back: number | undefined =
    before === undefined || before.branch !== seed.branch || !(h0! > 0)
      ? undefined
      : AutoMovieEngineMath.shortestDegrees(seed.swivel - before.swivel) / h0!;
  const ahead: number | undefined =
    after === undefined || after.branch !== seed.branch || !(h1! > 0)
      ? undefined
      : AutoMovieEngineMath.shortestDegrees(after.swivel - seed.swivel) / h1!;
  return {
    velocity:
      back !== undefined && ahead !== undefined
        ? (h1! * back + h0! * ahead) / (h0! + h1!)
        : (back ?? ahead ?? 0),
    acceleration:
      back !== undefined && ahead !== undefined
        ? (2 * (ahead - back)) / (h0! + h1!)
        : 0,
  };
}

/*
 * The quintic Hermite between two knots of position, velocity and acceleration
 * (the minimum-jerk boundary form of Flash and Hogan 1985).
 */
function prepareQuintic(
  p0: number,
  a: IRates,
  p1: number,
  b: IRates,
  h: number,
): (u: number) => number {
  return (u: number): number => {
    const u2: number = u * u;
    const u3: number = u2 * u;
    const u4: number = u3 * u;
    const u5: number = u4 * u;
    return (
      (1 - 10 * u3 + 15 * u4 - 6 * u5) * p0 +
      (u - 6 * u3 + 8 * u4 - 3 * u5) * h * a.velocity +
      (0.5 * u2 - 1.5 * u3 + 1.5 * u4 - 0.5 * u5) * h * h * a.acceleration +
      (0.5 * u3 - u4 + 0.5 * u5) * h * h * b.acceleration +
      (-4 * u3 + 7 * u4 - 3 * u5) * h * b.velocity +
      (10 * u3 - 15 * u4 + 6 * u5) * p1
    );
  };
}
