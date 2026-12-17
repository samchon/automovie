import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGraspPlacement } from "../grasp/IHumanGraspPlacement";
import { graspPlacement } from "../grasp/graspPlacement";
import { prepareHumanLimbReference } from "../mobility-aids/crutches/prepareHumanLimbReference";
import type { GraspReach } from "./prepare-human-grasp-search/GraspReach";
import type { GraspStance } from "./prepare-human-grasp-search/GraspStance";
import type { GraspTrial } from "./prepare-human-grasp-search/GraspTrial";
import type {
  GraspUseReader,
} from "./prepare-human-grasp-search/GraspUseReader";
import type { IBest } from "./prepare-human-grasp-search/IBest";
import type { ICandidate } from "./prepare-human-grasp-search/ICandidate";
import type { IFitted } from "./prepare-human-grasp-search/IFitted";
import type { IGoal } from "./prepare-human-grasp-search/IGoal";
import type { ILiftReading } from "./prepare-human-grasp-search/ILiftReading";
import type { IPair } from "./prepare-human-grasp-search/IPair";
import type { IQuery } from "./prepare-human-grasp-search/IQuery";
import type { IRequired } from "./prepare-human-grasp-search/IRequired";
import type { IStages } from "./prepare-human-grasp-search/IStages";
import type { IStroke } from "./prepare-human-grasp-search/IStroke";
import type { IStrokeKey } from "./prepare-human-grasp-search/IStrokeKey";
import { orderCarryGrasps } from "./prepare-human-grasp-search/orderCarryGrasps";
import { prepareFit } from "./prepare-human-grasp-search/prepareFit";
import { prepareGraspStance } from "./prepare-human-grasp-search/prepareGraspStance";
import { rankFixedGrasps } from "./prepare-human-grasp-search/rankFixedGrasps";
import { reached } from "./prepare-human-grasp-search/reached";

/**
 * The search of a symmetric grip's turns and tilts by the error the arm's fit
 * leaves over the grasp and its stroke, prepared for one body and arm.
 *
 * The reachable variant of a symmetric hand goal: among the goals a family of
 * turns produces (about a grasped part's own axis, where any azimuth wraps it
 * alike, or about the palm's normal, where the palm's contact is unchanged),
 * the one the arm can actually take from a posture, by the error left after
 * the arm's fit, in millimetres of the hand: the wrist's position miss plus
 * the hand's rotation miss carried as an arc over the hand's length, the
 * characteristic length that makes a pose error dimensionally homogeneous
 * (Angeles, Fundamentals of Robotic Mechanical Systems). The elbow's turn
 * from its hint about the shoulder-to-wrist line, the one freedom a placed
 * wrist leaves the elbow (Tolani, Goswami and Badler 2000), is reported as
 * `departure` and costs nothing here. The authored turn wins ties by a
 * hundredth of a millimetre per degree of turn. Grasp planners rank a part's
 * symmetric grasps by reachability the same way (Miller et al. 2003,
 * Automatic grasp planning using shape primitives), since an authored grip
 * frame alone may ask the wrist for more deviation than it has.
 *
 * A grip is held through a stroke, not at one instant: a lifted bottle is
 * still in the same grip at the top of the lift, a clasped hand at both ends
 * of the pump. `stroke` names those further key poses for a candidate, and a
 * candidate's error is the worst over the grasp and its keys, so the chosen
 * grip is the one the arm keeps over the whole stroke. Each key is fitted
 * with the grasp's own arm solution as its reference, unless it declares
 * `reference: false`, the way the law will show it; the returned `reference`
 * is that solution, for the law to pass on every goal of the stroke
 * (`HumanPosture.IGoal.reference`).
 * Parameter body: The body, unchanged through the queries.
 * Parameter side: The arm.
 * Parameter fixedPosture: Whether the issuer supplies a fixed posture and material
 * wrist frames, so a candidate may be fitted after its goal is built.
 * Returns: The stage of the posture the arm is fitted in (its other limbs and
 * trunk) and the grasp's elbow hint, world metres, which gives the query: at a
 * wrist goal of a turn and a tilt (degrees), the tilts and turns tried, the
 * stroke's keys, a required measure and the caller's admission, the chosen
 * reach. The stroke's keys are built from a candidate's grasp goal and from the
 * hand the arm shows for that goal: what is held is rigid in the shown hand, so
 * a key that places the held thing is built from the shown one. A grip within
 * the required measure's bound is chosen before any beyond it; with none
 * within, the one nearest the bound is returned for the caller to refuse. A
 * candidate the admission refuses is tried only when it refuses every one.
 */
export function prepareHumanGraspSearch(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  fixedPosture: boolean = false,
  stances?: ReadonlyMap<IAutoMovieMotionHumanPosture, () => GraspStance>,
  reuse?: Parameters<ReturnType<typeof prepareGraspStance>>[2],
): (
  posture: IAutoMovieMotionHumanPosture,
  bend: IAutoMovieVector3,
  reusePlacements?: boolean,
) => IQuery {
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const evaluate: ReturnType<typeof prepareFit> = prepareFit(body, side);
  const prepareStance: ReturnType<typeof prepareGraspStance> | undefined =
    fixedPosture && stances === undefined
      ? prepareGraspStance(body)
      : undefined;
  const referenceOf: ReturnType<typeof prepareHumanLimbReference> =
    prepareHumanLimbReference(limb);
  return (
    posture: IAutoMovieMotionHumanPosture,
    bend: IAutoMovieVector3,
    reusePlacements: boolean = false,
  ): IQuery => {
    // A moving course may share its explicit immutable support keys. Other
    // stroke callbacks can change posture between successive candidates.
    let stance: GraspStance | undefined;
    function fit(
      key: IAutoMovieMotionHumanGrasp.IKey,
      reference: IAutoMovieHumanLimbReference | undefined,
      full: boolean,
      handJudge?: boolean,
    ): IFitted {
      let fixed: GraspStance | undefined;
      if (
        key.posture.rotation === undefined &&
        key.posture.digits === undefined
      ) {
        if (prepareStance !== undefined && key.posture === posture)
          fixed = (stance ??= prepareStance(posture, undefined, reuse));
        else fixed = stances?.get(key.posture)?.();
      }
      return evaluate(key, reference, full, handJudge, fixed);
    }
    // Only overlapping immutable lists at this exact posture and elbow share
    // the initial fit and its fixed lift. Demands and winners stay per query.
    const fits: WeakMap<IHumanGraspPlacement, ICandidate> | undefined =
      fixedPosture && reusePlacements ? new WeakMap() : undefined;
    return (
      goal: IGoal,
      tilts: readonly number[],
      stroke: IStroke | undefined,
      turns: readonly number[],
      required?: IRequired,
      admits?: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean,
      stages?: IStages,
    ): GraspReach => {
      function candidate(placement: IHumanGraspPlacement): ICandidate {
        const known: ICandidate | undefined = fits?.get(placement);
        if (known !== undefined) return known;
        const grasp: IFitted = fixedPosture && stages?.placement !== undefined
          ? stages.placement(placement.wrist, (): IFitted =>
              fit({ posture, wrist: placement.wrist, bend }, undefined, false),
            )
          : fit(
              { posture, wrist: placement.wrist, bend },
              undefined,
              !fixedPosture,
            );
        const value: ICandidate = {
          ...placement,
          grasp,
          floor: grasp.miss + placement.preference,
        };
        fits?.set(placement, value);
        return value;
      }
      // With a required measure, a candidate that holds it comes before any
      // that does not, whatever their costs; among those that do not, the one
      // that misses it least is kept, for the caller's refusal.
      const start: IBest = {
        reach: undefined,
        least: Infinity,
        held: required === undefined,
        nearest: Infinity,
        use: stages?.use?.read,
      };

      // Only internal fixed carries can suspend. Public strokes and use
      // readers retain their ordinary callback and iterator lifetimes.
      const carryTolerance: number | undefined =
        fixedPosture && required === undefined
          ? stages?.carryTolerance
          : undefined;
      const suspended: Map<ICandidate, (incumbent: IBest) => IBest> | undefined =
        carryTolerance !== undefined && stroke !== undefined
          ? new Map()
          : undefined;
      // The better of the best so far and a candidate over the whole stroke.
      // Each stroke adds nonnegative errors to its grasp floor. Once its
      // complete score holds the required measure, an already beaten floor
      // cannot change the winner regardless of the remaining stroke keys.
      function better(
        best: IBest,
        next: ICandidate,
        probe?: number,
      ): IBest {
        const resume: ((incumbent: IBest) => IBest) | undefined = suspended?.get(
          next,
        );
        if (resume !== undefined)
          return probe === undefined ? resume(best) : best;
        const { turn, tilt, wrist, grasp, preference }: ICandidate = next;
        const reference: IAutoMovieHumanLimbReference = referenceOf(grasp.pose);
        const trial: GraspTrial | undefined =
          fixedPosture && stages?.handJudge && stages.worstKey
            ? (key) => fit(key, reference, false, true)
            : undefined;
        let miss: number = grasp.miss;
        let departure: number = grasp.departure;
        const keys: IAutoMovieMotionHumanGrasp.IKeyReading[] = [
          { miss: grasp.miss, judged: 0, bound: Infinity },
        ];

        // The keys are built as they are reached, so a key a candidate never
        // reaches, beaten by an earlier one, is never built.
        function lost(key: IStrokeKey): boolean {
          const handJudge: boolean | undefined = fixedPosture &&
            stages?.handJudge;
          const fitted: Pick<IFitted, "miss" | "departure" | "judged"> =
            trial !== undefined && key.trial?.read === trial
              ? key.trial.score
              : handJudge && key.measure !== undefined
                ? key.measure(
                    (): IFitted => fit(key, reference, false, true),
                    reference,
                  )
                : fit(key, reference, false, handJudge);
          const reading: IAutoMovieMotionHumanGrasp.IKeyReading = {
            miss: fitted.miss,
            judged: fitted.judged,
            bound: key.bound ?? Infinity,
          };
          keys.push(reading);
          miss = Math.max(miss, fitted.miss);
          departure = Math.max(departure, fitted.departure);
          if (best.held && miss + preference >= best.least) return true;
          // Only the fixed planners' worst-key measures have this bound.
          // A refusal can still beat an earlier, more distant refusal.
          if (
            fixedPosture && stages?.worstKey && required !== undefined &&
            best.reach !== undefined && key.judge !== undefined
          ) {
            const lower: number = required.measure([reading]);
            return lower > required.bound &&
              (best.held ||
              lower >= best.nearest);
          }
          return false;
        }
        if (stages?.lift !== undefined) {
          let lifted: ILiftReading | undefined = next.lift;
          if (lifted?.read !== stages.lift) {
            const fitted: IFitted = fit(
              { posture, bend, wrist: stages.lift(wrist, grasp.shown) },
              reference,
              false,
            );
            lifted =
              { read: stages.lift, miss: fitted.miss, departure: fitted.departure };
            if (fits !== undefined) next.lift = lifted;
          }
          keys.push({ miss: lifted.miss, judged: 0, bound: Infinity });
          miss = Math.max(miss, lifted.miss);
          departure = Math.max(departure, lifted.departure);
          if (best.held && miss + preference >= best.least) return best;
        }
        function keysOf(read: IStroke): ReturnType<IStroke> {
          return trial === undefined
            ? read(wrist, grasp.shown)
            : read(wrist, grasp.shown, trial);
        }
        for (
          const key of
          stages?.before === undefined ? [] : keysOf(stages.before)
        )
          if (lost(key)) return best;
        if (stages?.use !== undefined) {
          // A refused use is first requested after the earlier keys survive.
          const use: GraspUseReader = best.use ?? stages.use.prepare();
          if (best.use === undefined) best = { ...best, use };
          if (lost(use(grasp.shown))) return best;
        }
        if (probe !== undefined && stroke !== undefined) {
          const iterator: Iterator<IAutoMovieMotionHumanGrasp.IKey> =
            keysOf(stroke)[Symbol.iterator]();
          // A prefix above the raw tolerance cannot win the nearest
          // pass. It can still win on cost in stable grasp-floor order.
          function advance(incumbent: IBest, limit?: number): IBest {
            best = incumbent;
            if (miss + preference >= best.least) return best;
            for (;;) {
              const step: IteratorResult<IAutoMovieMotionHumanGrasp.IKey> = iterator.next();
              if (step.done) return finish();
              if (lost(step.value)) return best;
              if (limit !== undefined && miss > limit) {
                suspended!.set(next, advance);
                return best;
              }
            }
          }
          return advance(best, probe);
        } else if (stroke !== undefined)
          for (const key of keysOf(stroke)) if (lost(key)) return best;
        return finish();

        function finish(): IBest {
          const cost: number = miss + preference;
          const measured: number =
            required === undefined ? 0 : required.measure(keys);
          const holds: boolean =
            required === undefined || measured <= required.bound;
          if (
            best.reach !== undefined &&
            !(holds && !best.held) &&
            !(
              holds === best.held &&
              (holds ? cost < best.least : measured < best.nearest)
            )
          )
            return best;
          return {
            held: holds,
            nearest: measured,
            least: cost,
            use: best.use,
            reach: {
              turn,
              tilt,
              wrist,
              shown: grasp.shown,
              reference,
              miss,
              departure,
              keys,
              pose: grasp.pose,
            },
          };
        }
      }

      // With a fixed posture and no later keys or requirements, the grasp floor
      // is the final score. Admission can stop at the first valid candidate in
      // score order. Other material goals admit on demand before the arm
      // fit. General callbacks still admit up front and fit immediately.
      const orderedAdmission: typeof admits =
        carryTolerance !== undefined ||
        (fixedPosture && stroke === undefined && required === undefined && stages === undefined)
          ? admits
          : undefined;
      // The candidates left in score order, from the best so far on.
      function search(
        best: IBest,
        rest: ICandidate[],
      ): IBest {
        rest.sort((a: ICandidate, b: ICandidate): number => a.floor - b.floor);
        let found: IBest = best;
        for (const next of rest) {
          if (found.held && next.floor >= found.least) break;
          found = better(found, next);
        }
        return found;
      }
      // With no admitted wrist, the unrestricted first floor is the
      // fallback. Until a required measure holds, no cost can prune it.
      function fixed(
        choices: readonly IHumanGraspPlacement[],
        accepts?: typeof admits,
        screen?: typeof admits,
      ): IBest {
        let best: IBest = start;
        let first: ICandidate | undefined;
        for (const next of rankFixedGrasps(
          choices,
          screen === undefined
            ? candidate
            : (placement: IHumanGraspPlacement): ICandidate | undefined =>
                screen(placement.wrist) ? candidate(placement) : undefined,
          (): number | undefined => best.held ? best.least : undefined,
        )) {
          if (accepts === undefined) best = better(best, next);
          else {
            first ??= next;
            if (accepts(next.wrist)) return better(start, next);
          }
        }
        // No screened placement survived. The original contract admits
        // the whole family in this case, with the same stable order.
        if (screen !== undefined && best.reach === undefined)
          return fixed(choices);
        return first === undefined ? best : better(start, first);
      }

      // A carry takes the nearest closed grasp holding every key. A miss
      // at the first key already rules that candidate out of this pass.
      // Keep the fitted arm for the fallback ranking, in the original
      // order so an equal floor still breaks ties by authored order.
      function carry(
        choices: readonly IHumanGraspPlacement[],
        tolerance: number,
      ): IBest {
        const fitted: Map<IHumanGraspPlacement, ICandidate> = new Map();
        const deferred: Map<IHumanGraspPlacement, number> = new Map();
        for (const placement of orderCarryGrasps(choices, stages?.carryTier)) {
          if (admits !== undefined && !admits(placement.wrist)) continue;
          const lower: number = stages?.openingMiss?.(placement.wrist) ?? 0;
          if (lower > tolerance) {
            deferred.set(placement, lower);
            continue;
          }
          const next: ICandidate = candidate(placement);
          fitted.set(placement, next);
          if (next.grasp.miss > tolerance) continue;
          const full: IBest = better(start, next, tolerance);
          if (full.reach !== undefined && full.reach.miss <= tolerance)
            return full;
        }
        // The nearest pass cannot use an out-of-reach wrist, but the
        // unrestricted fallback can. Merge deferred fits in stable floor
        // order before resuming any suspended stroke.
        if (deferred.size > 0) {
          let best: IBest = start;
          for (const next of rankFixedGrasps(
            choices.filter((item: IHumanGraspPlacement): boolean =>
              fitted.has(item) || deferred.has(item)),
            (item: IHumanGraspPlacement): ICandidate => fitted.get(item) ?? candidate(item),
            (): number => best.least,
            deferred,
          )) best = better(best, next);
          return best;
        }
        if (fitted.size === 0) return fixed(choices);
        const ranked: ICandidate[] = [];
        for (const placement of choices) {
          const next: ICandidate | undefined = fitted.get(placement);
          if (next !== undefined) ranked.push(next);
        }
        return search(start, ranked);
      }

      // The ordinary public query fits immediately after its goal callback.
      if (!fixedPosture) {
        const found: IBest = search(start, Array.from(placements(), candidate));
        return reached(found);
      }
      const pending: readonly IHumanGraspPlacement[] =
        typeof goal === "function" ? [...placements()] : goal;
      if (pending.length === 0) return reached(start);
      function complete(found: IBest): GraspReach {
        // An arm fit already solves every coupled limb. Only an omitted
        // digit goal can leave the winning pose incomplete.
        if (posture.digits === undefined) return reached(found);
        const reach: IAutoMovieMotionHumanGrasp.IReach = found.reach!;
        // Fixed material rankings consume the shown wrist, reference and
        // misses. Finish the digits only for a consumer of the whole pose.
        let pose: IAutoMovieMotionHumanGrasp.IReach["pose"] | undefined;
        return {
          ...reached(found),
          get pose(): IAutoMovieMotionHumanGrasp.IReach["pose"] {
            pose ??= fit({ posture, wrist: reach.wrist, bend }, undefined, true).pose;
            return pose;
          },
        };
      }
      if (carryTolerance !== undefined)
        return complete(carry(pending, carryTolerance));
      return complete(
        fixed(
          pending,
          orderedAdmission,
          orderedAdmission === undefined && typeof goal !== "function"
            ? admits
            : undefined,
        ),
      );

      function* placements(): IterableIterator<IHumanGraspPlacement> {
        if (typeof goal !== "function") {
          const admitted = admits === undefined || orderedAdmission !== undefined
            ? goal
            : goal.filter(({ wrist }) => admits(wrist));
          yield* admitted.length === 0 ? goal : admitted;
          return;
        }
        const pairs: IPair[] = turns.flatMap((turn: number): IPair[] =>
          tilts.map((tilt: number): IPair => ({ turn, tilt })),
        );
        const taken =
          admits === undefined || orderedAdmission !== undefined
            ? pairs
            : pairs.filter(({ turn, tilt }) => admits(goal(turn, tilt)));
        for (const { turn, tilt } of taken.length === 0 ? pairs : taken) {
          const wrist: IAutoMovieMotionHumanHand.IWrist = goal(turn, tilt);
          if (fixedPosture) {
            yield graspPlacement(turn, tilt, wrist);
            continue;
          }
          // A general callback may overwrite both nested objects on its
          // next call. Later strokes and the winner need this exact goal.
          const point: IAutoMovieVector3 = wrist.point;
          const rotation: IAutoMovieQuaternion = wrist.rotation;
          yield graspPlacement(turn, tilt, {
            point: { x: point.x, y: point.y, z: point.z },
            rotation: {
              x: rotation.x,
              y: rotation.y,
              z: rotation.z,
              w: rotation.w,
            },
          });
        }
      }
    };
  };
}
