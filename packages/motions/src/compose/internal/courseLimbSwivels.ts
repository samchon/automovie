import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { HumanLimbFit } from "../../posture/internal/HumanLimbFit";
import { refitHumanPosture } from "../../posture/internal/refitHumanPosture";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { resolveHumanPostureSource } from "../../posture/internal/resolveHumanPostureSource";
import { AutoMovieMotionHumanArmAngles } from "./AutoMovieMotionHumanArmAngles";
import { AutoMovieMotionHumanArmCourse } from "./AutoMovieMotionHumanArmCourse";
import { courseHumanElbowPath } from "./courseHumanElbowPath";
import { courseLimbSwivelKnots } from "./courseLimbSwivelKnots";

/*
 * The swivel-and-branch course of a plan's limb goals, read by a display that
 * keeps the goals and places each limb in closed form at the course's swivel
 * (`IAutoMovieSwivelNear.prescribed`, `courseLimbSwivels.swivels`).
 */
export namespace courseLimbSwivels {
  /*
   * What a swivel course is fitted from.
   */
  export interface IPrepare {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The plan's posture, with its goals, at a second since the plan's start.
     */
    posture(seconds: number): IAutoMovieMotionHumanPosture;

    /*
     * The limbs whose swivels are coursed.
     */
    limbs: readonly AutoMovieHumanLimb[];

    /*
     * The seconds since the plan's start the course covers.
     */
    span: ISpan;

    /*
     * Seconds inside the span the course keeps a knot at (the plan's events);
     * none when absent.
     */
    instants?: readonly number[];

    /*
     * Each limb's swivel and branch as the span is entered (the arm a display
     * showed at the cut into the plan), at which the first knot is placed; the
     * first knot is cold when absent.
     */
    entry?: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>;
  }

  /*
   * The seconds a course covers.
   */
  export interface ISpan {
    /*
     * The first second, from the plan's start.
     */
    start: number;

    /*
     * The last second.
     */
    end: number;
  }
  /*
   * The bones a limb's fit writes, in chain order, its end joint third.
   * Parameter limb: The limb.
   * Returns: The upper and lower segment, the end joint, and a leg's toes.
   */
  export function chain(
    limb: AutoMovieHumanLimb,
  ): readonly AutoMovieHumanoidBone[] {
    switch (limb) {
      case "leftArm":
        return ["leftUpperArm", "leftLowerArm", "leftHand"];
      case "rightArm":
        return ["rightUpperArm", "rightLowerArm", "rightHand"];
      case "leftLeg":
        return ["leftUpperLeg", "leftLowerLeg", "leftFoot", "leftToes"];
      case "rightLeg":
        return ["rightUpperLeg", "rightLowerLeg", "rightFoot", "rightToes"];
    }
  }

  /*
   * Each coursed limb's swivel and branch at a second.
   */
  export type Swivels = (
    seconds: number,
  ) => ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>;

  /*
   * The swivel-and-branch course of a plan's limb goals, for a display that
   * keeps the goals and places each limb in closed form at the course's swivel
   * (`IAutoMovieSwivelNear.prescribed`).
   *
   * The course continues each limb's swivel, branch and forearm twist along
   * time, one knot after another (interval continuation: the swivel is the one
   * free coordinate of an arm on its goal, Tolani, Goswami and Badler 2000,
   * section 3.2.4, and its feasible arc moves with the goal). Its knots lie on
   * the frame grid (`AutoMovieMotionHumanArmCourse.STEP`) and at the plan's
   * instants. The first is placed at the swivels the limbs enter the span with
   * (`IPrepare.entry`), cold without them; every later one is a fit continuing
   * the knot just before it, so each knot is reached from its neighbour by the
   * continued fit's own bounded step and no knot depends on a farther one. The
   * other limbs a knot's resolve fits (a seated leg on its rest) continue the
   * knot before's fits too, so no knot after the first sweeps any limb. Where a
   * continued arm's admitted arc vanishes, its fit refuses (`HumanLimbFit`)
   * rather than jumping, and the arm's change to the elbow path that takes the
   * turn is planned over the stretch between the plan's instants about it
   * (`courseHumanElbowPath`). A second between two knots lies on the minimum-jerk
   * path through the knots (Flash and Hogan 1985: a quintic between each two
   * whose position, velocity and acceleration carry across each knot,
   * `courseLimbSwivelKnots.rates` and `between`). The goals stay the displayed
   * ones; only the branch, swivel and twist come from the course, so no read
   * searches. The knots and the path through them are made in order when the
   * course is made, so a read only evaluates them and the course is the same in
   * any reading order.
   * Parameter props: The posture reader, the limbs, the span and the knotted
   * instants.
   * Returns: Each limb's swivel and branch at a second.
   */
  export function swivels(props: IPrepare): Swivels {
    const { body, posture: goals, limbs, span }: IPrepare = props;
    // A seed continued across `steps` grid frames refines within one step a
    // frame (`IAutoMovieSwivelNear.steps`): the swivel's speed limit, which a
    // fit spanning one frame keeps by default.
    function near(
      seeds: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>,
      prescribed: boolean,
      steps: number = 1,
    ): Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> {
      const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
      for (const [limb, seed] of seeds)
        out[limb] = {
          ...seed,
          tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
          ...(prescribed ? { prescribed: true } : {}),
          ...(steps === 1 ? {} : { steps }),
        };
      return out;
    }
    function fit(
      seconds: number,
      from?: courseLimbSwivelKnots.ISwivelKnot,
      prescribed: boolean = false,
      planned?: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>,
      read?: IAutoMovieMotionHumanPosture,
      steps: number = 1,
    ): courseLimbSwivelKnots.ISwivelKnot {
      // A knot continues the knot just before it (its branch, swivel and
      // twist, refined, where they stay legal), the warm start a display
      // holds a limb's branch by, or the knot `steps` frames before it; a
      // limb whose elbow path the course planned here is placed where the
      // plan puts it.
      const posture: IAutoMovieMotionHumanPosture = read ?? goals(seconds);
      // A knot whose coursed goals all carry their law's own planned swivel
      // (`IAutoMovieHumanLimbGoal.seed`, the sail's tiller arm) reads that
      // swivel: every reader places such a limb at its seed in closed form
      // over any seed it continues (`refitHumanPosture`), so a resolve here
      // would refit the other limbs and place the seeded ones for knots no
      // reader takes. The other limbs' continuation seeds carry on from the
      // knot before.
      const coursed: AutoMovieHumanLimb[] = limbs.filter(
        (limb: AutoMovieHumanLimb): boolean =>
          posture.limbs[limb] !== undefined,
      );
      if (
        planned === undefined &&
        coursed.length !== 0 &&
        coursed.every(
          (limb: AutoMovieHumanLimb): boolean =>
            posture.limbs[limb]!.seed !== undefined,
        )
      )
        return {
          seconds,
          seeds: new Map(
            coursed.map(
              (
                limb: AutoMovieHumanLimb,
              ): [AutoMovieHumanLimb, IAutoMovieSwivelSeed] => [
                limb,
                posture.limbs[limb]!.seed!,
              ],
            ),
          ),
          fits: from?.fits ?? new Map(),
          held: new Set<AutoMovieHumanLimb>(coursed),
        };
      const continued: Partial<
        Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>
      > = {
        ...(from === undefined ? {} : near(from.seeds, prescribed, steps)),
        ...(planned === undefined ? {} : near(planned, true)),
      };
      // Every other limb the knot before fitted (a seated leg on its rest, a
      // foot on a rail) continues that fit too, refined from its seed rather
      // than swept afresh at every knot; the course does not give it to the
      // display, whose legs keep their own fits.
      for (const [limb, seed] of from?.fits ?? [])
        if (
          continued[limb] === undefined &&
          !limbs.includes(limb) &&
          posture.limbs[limb] !== undefined
        )
          continued[limb] = {
            ...seed,
            tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
            ...(steps === 1 ? {} : { steps }),
          };
      // A limb whose goal begins after the knot before (a hand laid on the
      // floor mid-turn, a fist taking its grip), the plan writing it no goal
      // there, has no fit there to continue: its fit starts from the swivel
      // and branch its arm has in the plan's own posture at this second,
      // its joints without the goal, refined from there as a continued knot
      // is, so the course takes the limb on from the arm the plan showed
      // rather than from a cold fit, which may take another solution of the
      // same goal (Tolani, Goswami and Badler 2000, section 3.2.4: the
      // feasible swivel nearest the reference). A limb whose goal the knot
      // before held but whose fit reported no seed there keeps its own fit.
      if (from !== undefined) {
        let shown: IAutoMoviePose | undefined;
        for (const limb of limbs) {
          if (
            continued[limb] !== undefined ||
            posture.limbs[limb] === undefined ||
            from.held?.has(limb) !== false
          )
            continue;
          shown ??= resolveHumanPosture(body, { ...posture, limbs: {} });
          const seed: IAutoMovieSwivelSeed | null = HumanLimbFit.seed(
            body,
            shown,
            limb,
          );
          // The swivel and the branch only: the forearm's turn the goal's own
          // hand attitude fixes once the elbow is placed, and the shown arm's
          // turn is of a hand not yet on the goal.
          if (seed !== null)
            continued[limb] = {
              swivel: seed.swivel,
              branch: seed.branch,
              tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
            };
        }
      }
      // A continued knot's seeds are the resolve's limb fits on the second's
      // assembly (`refitHumanPosture.constructed`); a cold one is the plain
      // resolve.
      let solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded;
      if (Object.keys(continued).length === 0)
        solved = resolveHumanPosture.seeded(body, posture);
      else {
        const assembly: IAutoMovieMotionHumanPosture.IAssembled =
          resolveHumanPostureSource.assemble(body, posture);
        solved = refitHumanPosture.constructed(
          body,
          assembly.pose,
          assembly.limbs,
          continued,
        );
      }
      const seeds: Map<AutoMovieHumanLimb, IAutoMovieSwivelSeed> = new Map();
      // A held limb whose fit reports no seed here (its fit fell back to the
      // bend planes, the legal reach shell missed) keeps the knot before's
      // seed, the continuation the fallback's other solution must not break;
      // with none before, it is seeded by the swivel and branch its fitted arm
      // shows, read in closed form (`HumanLimbFit.seed`). So the course leaves
      // no second a read would fill from another solution, and the next knot
      // continues the arm, never cold.
      for (const limb of limbs) {
        const seed: IAutoMovieSwivelSeed | null | undefined =
          solved.seeds[limb] ??
          (posture.limbs[limb] === undefined
            ? undefined
            : (from?.seeds.get(limb) ??
              HumanLimbFit.seed(body, solved.pose, limb)));
        if (seed !== undefined && seed !== null) seeds.set(limb, seed);
      }
      const fits: Map<AutoMovieHumanLimb, IAutoMovieSwivelSeed> = new Map();
      for (const [limb, seed] of Object.entries(solved.seeds) as [
        AutoMovieHumanLimb,
        IAutoMovieSwivelSeed | null | undefined,
      ][])
        if (!limbs.includes(limb) && seed !== undefined && seed !== null)
          fits.set(limb, seed);
      return {
        seconds,
        seeds,
        fits,
        held: new Set<AutoMovieHumanLimb>(
          limbs.filter(
            (limb: AutoMovieHumanLimb): boolean =>
              posture.limbs[limb] !== undefined,
          ),
        ),
      };
    }

    // Put the frame grid between the plan's instants so a rounded frame and
    // its event cannot introduce a near-zero interval in the spline.
    const times: readonly number[] = AutoMovieMotionHumanArmCourse.grid({
      ...span,
      ready: span.start,
      relax: span.start,
      knots: (props.instants ?? []).filter(
        (t: number): boolean => t > span.start && t < span.end,
      ),
    });

    // The first knot places the limbs at the swivels they enter the span
    // with (prescribed: refined only where that placement does not stand),
    // so the course leaves the cut where the display showed the arm; each
    // knot after it continues the one before.
    const entered: courseLimbSwivelKnots.ISwivelKnot | undefined =
      props.entry === undefined
        ? undefined
        : { seconds: span.start, seeds: props.entry };
    // A knot whose posture, goals included, is the knot before's keeps that
    // knot's fit: the base, goals and contacts are fixed, so the hold reuses
    // the prepared pose (`transitions.md`, pose by time), as
    // `AutoMovieMotionHumanArmChain` keeps an unchanged instant; a refit would
    // only step the held swivel a resolution away and back. The posture texts
    // live with this course's construction alone.
    const texts: WeakMap<courseLimbSwivelKnots.ISwivelKnot, string> =
      new WeakMap();
    // The postures a stride read ahead, by knot, until a knot is laid there.
    const read: Map<number, IRead> = new Map();
    function readAt(k: number): IRead {
      let out: IRead | undefined = read.get(k);
      if (out === undefined) {
        const posture: IAutoMovieMotionHumanPosture = goals(times[k]!);
        out = { posture, text: JSON.stringify(posture) };
        read.set(k, out);
      }
      return out;
    }
    function laidAt(
      k: number,
      before: courseLimbSwivelKnots.ISwivelKnot | undefined,
      fresh: (
        posture: IAutoMovieMotionHumanPosture,
      ) => courseLimbSwivelKnots.ISwivelKnot,
    ): courseLimbSwivelKnots.ISwivelKnot {
      const { posture, text }: IRead = readAt(k);
      read.delete(k);
      const knot: courseLimbSwivelKnots.ISwivelKnot =
        before !== undefined && texts.get(before) === text
          ? { ...before, seconds: times[k]! }
          : fresh(posture);
      texts.set(knot, text);
      return knot;
    }
    // A knot stands fitted on every grid frame only where the swivels need
    // it: a predictor-corrector continuation with step-size control (Allgower
    // and Georg 1990, "Numerical Continuation Methods", sections 6.1 and
    // 9.2). The knot a stride ahead is fitted continuing the last knot
    // fitted, the same corrector a dense course runs from the knot before, so
    // where a continued fit keeps any seed on a flat stretch (a forearm at its
    // twist limit) the stride holds as the dense course would rather than
    // keeping an extrapolated swivel; the knots strode over are laid on the
    // line between the stride's two fitted knots.
    //
    // The bound is the engine's stated resolution of a swivel
    // (`AutoMovieEngineRomTolerance`): each swivel and forearm twist of a laid
    // knot within it of the dense course. Where the swivel is locally
    // quadratic in time over a stride, the local error model of step-size
    // control (Hairer, Norsett and Wanner 1993, "Solving Ordinary Differential
    // Equations I", section II.4), a stride of m grid steps after two fitted
    // knots d steps apart misses the line through them by |c| m (m + d) at its
    // far knot, while the chord between its ends misses the path by at most
    // |c| m^2 / 4, at its middle: m / (4 (m + d)) of the far miss, under a
    // quarter. So a stride stands where every arm keeps its branch, lands
    // inside the bracket its fit refines, and misses the line by at most
    // `STRIDE_ACCEPT`, four times the resolution. The far knot's fit spans
    // the stride's m frames and refines within m steps of the last knot
    // (`IAutoMovieSwivelNear.steps`): the swivel's speed limit of one step a
    // frame, the dense course's own, held as a rate rather than one step a
    // fit, as a slew-rate limiter bounds its output's change by its rate times
    // the time elapsed (Modelica Standard Library 7ac7a113d,
    // `Modelica/Blocks/Nonlinear.mo`, `SlewRateLimiter`; ruckig 4b30fdc,
    // `max_velocity` over each `delta_time`).
    //
    // The stride's length is the controller's (Hairer, Norsett and Wanner,
    // section II.4, as SciPy's `RungeKutta._step_impl` runs it: v1.13.0,
    // `scipy/integrate/_ivp/rk.py`, lines 149-165): after a miss e, the next
    // stride is the last one times `SAFETY` (`STRIDE_ACCEPT` / e)^(1/2), the
    // secant's error being of second order, grown at most `GROWTH` times and
    // not at all right after a refused stride, which shrinks by the same rule.
    // A dense knot is a stride of one whose miss comes free, so the course
    // strides only after its swivels kept the bound. What the miss cannot see
    // is read instead: every knot a stride passes has its posture read, and
    // the stride ends before the first whose held goals differ from the last
    // knot's, so a goal that begins or ends inside it is fitted where it
    // does. A stride never passes one of the plan's instants or the span's
    // end, which stay fitted knots (AutoKnots' knots at the path's event
    // times, others only where the bound needs them: Vitenti et al. 2024).
    //
    // The strides live in `laid`'s own callbacks: a buffered stride serves
    // only the knot it was laid after, so a stretch `laid` plans afresh
    // (`planned`) discards it.
    let fitted: IFitted[] = [];
    let ahead:
      | {
          expect: courseLimbSwivelKnots.ISwivelKnot;
          knots: Map<number, courseLimbSwivelKnots.ISwivelKnot>;
          last: number;
        }
      | undefined;
    let stride: number = 1;
    let refused: boolean = false;
    // Each arm's swivel and forearm twist at knot j on the line through the
    // last two fitted knots; the last knot's own where only one is fitted or
    // the arm changed branch between them.
    function predicted(
      prior: IFitted | undefined,
      last: IFitted,
      j: number,
    ): Map<AutoMovieHumanLimb, IAutoMovieSwivelSeed> {
      const share: number =
        prior === undefined
          ? 0
          : (times[j]! - times[last.index]!) /
            (times[last.index]! - times[prior.index]!);
      const out: Map<AutoMovieHumanLimb, IAutoMovieSwivelSeed> = new Map();
      for (const [limb, seed] of last.knot.seeds) {
        const was: IAutoMovieSwivelSeed | undefined =
          prior?.knot.seeds.get(limb);
        out.set(
          limb,
          was === undefined || was.branch !== seed.branch
            ? seed
            : {
                ...seed,
                swivel: seed.swivel + turn(seed.swivel - was.swivel) * share,
                ...(seed.twist === undefined || was.twist === undefined
                  ? {}
                  : { twist: seed.twist + (seed.twist - was.twist) * share }),
              },
        );
      }
      return out;
    }
    // Whether a posture holds a goal on exactly the coursed limbs a knot
    // holds.
    function holding(
      posture: IAutoMovieMotionHumanPosture,
      knot: courseLimbSwivelKnots.ISwivelKnot,
    ): boolean {
      return limbs.every(
        (limb: AutoMovieHumanLimb): boolean =>
          (posture.limbs[limb] !== undefined) ===
          (knot.held?.has(limb) ?? false),
      );
    }
    function strode(
      k: number,
      before: courseLimbSwivelKnots.ISwivelKnot,
    ): courseLimbSwivelKnots.ISwivelKnot | undefined {
      const last: IFitted | undefined = fitted.at(-1);
      if (last === undefined || last.index !== k - 1 || last.knot !== before)
        return undefined;
      // A held posture is the dense course's copy, no fit to save.
      if (readAt(k).text === texts.get(last.knot)) return undefined;
      const prior: IFitted | undefined = fitted.at(-2);
      let limit: number = k;
      while (limit < times.length - 1 && !instantSet.has(times[limit]!))
        ++limit;
      let m: number = Math.min(stride, limit - last.index);
      for (let i: number = k; i <= last.index + m; ++i)
        if (!holding(readAt(i).posture, last.knot)) {
          m = i - 1 - last.index;
          break;
        }
      while (m >= 2) {
        const j: number = last.index + m;
        const expected: Map<AutoMovieHumanLimb, IAutoMovieSwivelSeed> =
          predicted(prior, last, j);
        let trial: courseLimbSwivelKnots.ISwivelKnot | undefined;
        try {
          const { posture, text }: IRead = readAt(j);
          trial = fit(times[j]!, last.knot, false, undefined, posture, m);
          texts.set(trial, text);
        } catch {
          trial = undefined;
        }
        const miss: number =
          trial === undefined
            ? Infinity
            : missed(expected, trial, last.knot, m);
        if (trial !== undefined && miss <= STRIDE_ACCEPT) {
          const knots: Map<number, courseLimbSwivelKnots.ISwivelKnot> =
            new Map();
          const span: number = times[j]! - times[last.index]!;
          for (let i: number = k; i < j; ++i)
            knots.set(
              i,
              along(
                last.knot,
                trial,
                (times[i]! - times[last.index]!) / span,
                times[i]!,
              ),
            );
          knots.set(j, trial);
          for (let i: number = k; i <= j; ++i) read.delete(i);
          fitted = [last, { index: j, knot: trial }];
          stride = strideAfter(m, miss, refused);
          refused = false;
          const first: courseLimbSwivelKnots.ISwivelKnot = knots.get(k)!;
          ahead = { expect: first, knots, last: j };
          return first;
        }
        refused = true;
        m = strideAfter(m, miss, true);
      }
      stride = 1;
      return undefined;
    }
    const instantSet: ReadonlySet<number> = new Set<number>(
      props.instants ?? [],
    );
    // Every knot is fitted here, in order, and the minimum-jerk path through
    // them (`courseLimbSwivelKnots.rates`, Flash and Hogan 1985) is prepared
    // over all of them: the course returned only evaluates them.
    // Where a continued arm's admitted arc vanishes while another elbow path
    // takes the hand's turn, its change of path is planned and the stretch's
    // knots place the arm where the plan puts it, the other limbs continued
    // (`courseHumanElbowPath.laid`).
    const knots: courseLimbSwivelKnots.ISwivelKnot[] =
      courseHumanElbowPath.laid<courseLimbSwivelKnots.ISwivelKnot>({
        body,
        times,
        instants: instantSet,
        posture: goals,
        first: (): courseLimbSwivelKnots.ISwivelKnot => {
          const knot: courseLimbSwivelKnots.ISwivelKnot = laidAt(
            0,
            undefined,
            (
              posture: IAutoMovieMotionHumanPosture,
            ): courseLimbSwivelKnots.ISwivelKnot =>
              fit(times[0]!, entered, true, undefined, posture),
          );
          fitted = [{ index: 0, knot }];
          stride = 1;
          refused = false;
          return knot;
        },
        next: (
          k: number,
          before: courseLimbSwivelKnots.ISwivelKnot,
        ): courseLimbSwivelKnots.ISwivelKnot => {
          // A knot of the stride laid after the knot before.
          if (ahead !== undefined && ahead.expect === before) {
            const knot: courseLimbSwivelKnots.ISwivelKnot | undefined =
              ahead.knots.get(k);
            if (knot !== undefined) {
              if (k === ahead.last) ahead = undefined;
              else ahead.expect = knot;
              return knot;
            }
          }
          ahead = undefined;
          if (stride >= 2) {
            const knot: courseLimbSwivelKnots.ISwivelKnot | undefined = strode(
              k,
              before,
            );
            if (knot !== undefined) return knot;
          }
          const knot: courseLimbSwivelKnots.ISwivelKnot = laidAt(
            k,
            before,
            (
              posture: IAutoMovieMotionHumanPosture,
            ): courseLimbSwivelKnots.ISwivelKnot =>
              fit(times[k]!, before, false, undefined, posture),
          );
          // A dense knot is a stride of one: its miss of the line through
          // the two knots fitted before it sets the next stride.
          const last: IFitted | undefined = fitted.at(-1);
          const miss: number =
            last === undefined || last.index !== k - 1 || last.knot !== before
              ? Infinity
              : missed(predicted(fitted.at(-2), last, k), knot, last.knot);
          fitted = [...fitted.slice(-1), { index: k, knot }];
          stride = strideAfter(1, miss, refused);
          refused = false;
          return knot;
        },
        arm: (
          knot: courseLimbSwivelKnots.ISwivelKnot,
          k: number,
          limb: courseHumanElbowPath.Limb,
        ): IAutoMovieMotionHumanArmAngles.IAngles =>
          AutoMovieMotionHumanArmAngles.angles(
            resolveHumanPosture.seeded(
              body,
              goals(times[k]!),
              undefined,
              near(knot.seeds, true),
            ).pose,
            courseHumanElbowPath.side(limb),
          ),
        seed: (
          knot: courseLimbSwivelKnots.ISwivelKnot,
          limb: courseHumanElbowPath.Limb,
        ): IAutoMovieSwivelSeed | undefined => knot.seeds.get(limb),
        planned: (
          k: number,
          before: courseLimbSwivelKnots.ISwivelKnot,
          limb: courseHumanElbowPath.Limb,
          arm: IAutoMovieMotionHumanArmTrajectory.IPlayed,
        ): courseLimbSwivelKnots.ISwivelKnot => {
          // A planned stretch is no continuation to stride from.
          ahead = undefined;
          fitted = [];
          stride = 1;
          refused = false;
          const seed: IAutoMovieSwivelSeed | null = courseHumanElbowPath.seed(
            body,
            goals(times[k]!),
            limb,
            arm,
          );
          return fit(
            times[k]!,
            before,
            false,
            seed === null ? undefined : new Map([[limb, seed]]),
          );
        },
      });
    const rates: courseLimbSwivelKnots.Rates[] = courseLimbSwivelKnots.rates(
      knots,
      limbs,
    );
    return (
      seconds: number,
    ): ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> => {
      const at: number = Math.min(Math.max(seconds, span.start), span.end);
      if (times.length === 1) return knots[0]!.seeds;
      let low: number = 0;
      let high: number = times.length - 1;
      while (high - low > 1) {
        const middle: number = (low + high) >> 1;
        if (times[middle]! <= at) low = middle;
        else high = middle;
      }
      return courseLimbSwivelKnots.between(
        at,
        knots[low]!,
        knots[high]!,
        rates[low]!,
        rates[high]!,
      );
    };
  }
}

/*
 * A fitted knot of a swivel course and its index on the course's grid.
 */
interface IFitted {
  index: number;
  knot: courseLimbSwivelKnots.ISwivelKnot;
}

/*
 * A posture a swivel course read at a knot, with its canonical text.
 */
interface IRead {
  posture: IAutoMovieMotionHumanPosture;
  text: string;
}

/*
 * The largest miss of a kept stride, degrees of swivel or forearm twist: four
 * times the engine's stated resolution of a swivel
 * (`AutoMovieEngineRomTolerance`), so the knots laid between the stride's ends
 * stay within that resolution of the dense course where the swivel is locally
 * quadratic: the chord misses the path by under a quarter of the far knot's
 * miss of the secant (`courseLimbSwivels.swivels`).
 */
const STRIDE_ACCEPT: number = 4 * AutoMovieEngineRomTolerance;

/*
 * The step-size controller's safety factor, which keeps the next stride's
 * expected miss under the bound: Hairer, Norsett and Wanner's `fac` = 0.9
 * (1993, section II.4), SciPy's `SAFETY` (v1.13.0,
 * `scipy/integrate/_ivp/rk.py`, line 8).
 */
const SAFETY: number = 0.9;

/*
 * The most one stride grows over the stride before it: Hairer, Norsett and
 * Wanner's `facmax`, which they keep between 1.5 and 5 (1993, section II.4);
 * the least there that grows a stride of one grid step at all, since a stride
 * is a whole number of steps.
 */
const GROWTH: number = 2;

/*
 * The stride after one of `m` grid steps that missed its prediction by `miss`
 * degrees: Hairer, Norsett and Wanner's step-size rule (1993, section II.4)
 * for the secant's second-order error, as SciPy's
 * `RungeKutta._step_impl` applies it (v1.13.0, `scipy/integrate/_ivp/rk.py`,
 * lines 149-165): grown at most `GROWTH` times, not grown after a refusal, and
 * shrunk by the same rule when refused. At least one step.
 */
function strideAfter(m: number, miss: number, refused: boolean): number {
  const most: number = refused ? 1 : GROWTH;
  const factor: number =
    miss === 0
      ? most
      : Math.min(most, SAFETY * Math.sqrt(STRIDE_ACCEPT / miss));
  return Math.max(1, Math.floor(m * factor));
}

/*
 * An angle difference taken the short way round, degrees in (-180, 180].
 */
function turn(degrees: number): number {
  const wrapped: number = degrees - 360 * Math.round(degrees / 360);
  return wrapped === -180 ? 180 : wrapped;
}

/*
 * How far a tried knot's swivels and forearm twists lie from their prediction,
 * degrees: the largest of its arms'; infinite where an arm's goal begins or
 * ends, an arm changes branch or gains or loses its twist, or a swivel lands
 * near the edge of the bracket its fit, continued from the last knot across
 * `steps` grid frames, refines within (`AutoMovieEngineHingedArmSwivel.reach`),
 * where the optimum may lie further off.
 */
function missed(
  predicted: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>,
  knot: courseLimbSwivelKnots.ISwivelKnot,
  last: courseLimbSwivelKnots.ISwivelKnot,
  steps: number = 1,
): number {
  if (knot.seeds.size !== predicted.size) return Infinity;
  const was: ReadonlySet<AutoMovieHumanLimb> = last.held ?? new Set();
  const now: ReadonlySet<AutoMovieHumanLimb> = knot.held ?? new Set();
  if (was.size !== now.size) return Infinity;
  for (const limb of was) if (!now.has(limb)) return Infinity;
  let worst: number = 0;
  for (const [limb, seed] of knot.seeds) {
    const expected: IAutoMovieSwivelSeed | undefined = predicted.get(limb);
    if (expected === undefined || expected.branch !== seed.branch)
      return Infinity;
    if ((seed.twist === undefined) !== (expected.twist === undefined))
      return Infinity;
    const from: IAutoMovieSwivelSeed | undefined = last.seeds.get(limb);
    if (
      from === undefined ||
      Math.abs(turn(seed.swivel - from.swivel)) >=
        AutoMovieEngineHingedArmSwivel.reach({ steps }) -
          2 * AutoMovieEngineHingedArmSwivel.RESOLUTION
    )
      return Infinity;
    worst = Math.max(
      worst,
      Math.abs(turn(seed.swivel - expected.swivel)),
      seed.twist === undefined ? 0 : Math.abs(seed.twist - expected.twist!),
    );
  }
  return worst;
}

/*
 * The knot a share of the way from one fitted knot to the next, at its own
 * second: each arm's swivel and forearm twist on the line between the two on
 * one branch, both of which the course's path interpolates
 * (`courseLimbSwivelKnots.rates`); every other record the first knot's.
 */
function along(
  from: courseLimbSwivelKnots.ISwivelKnot,
  to: courseLimbSwivelKnots.ISwivelKnot,
  share: number,
  seconds: number,
): courseLimbSwivelKnots.ISwivelKnot {
  const seeds: Map<AutoMovieHumanLimb, IAutoMovieSwivelSeed> = new Map();
  for (const [limb, seed] of from.seeds) {
    const next: IAutoMovieSwivelSeed | undefined = to.seeds.get(limb);
    seeds.set(
      limb,
      next === undefined || next.branch !== seed.branch
        ? seed
        : {
            ...seed,
            swivel: seed.swivel + turn(next.swivel - seed.swivel) * share,
            ...(seed.twist === undefined || next.twist === undefined
              ? {}
              : { twist: seed.twist + (next.twist - seed.twist) * share }),
          },
    );
  }
  return { ...from, seconds, seeds };
}
