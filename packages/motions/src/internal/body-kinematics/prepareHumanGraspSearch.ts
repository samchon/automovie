import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGraspPlacement } from "../grasp/IHumanGraspPlacement";
import { graspPlacement } from "../grasp/graspPlacement";
import { prepareHumanLimbReference } from "../mobility-aids/crutches/prepareHumanLimbReference";
import type { GraspReach } from "./prepare-human-grasp-search/GraspReach";
import type {
  GraspUseReader,
} from "./prepare-human-grasp-search/GraspUseReader";
import type { IBest } from "./prepare-human-grasp-search/IBest";
import type { ICandidate } from "./prepare-human-grasp-search/ICandidate";
import type { IFitted } from "./prepare-human-grasp-search/IFitted";
import type { IGoal } from "./prepare-human-grasp-search/IGoal";
import type { IPair } from "./prepare-human-grasp-search/IPair";
import type { IQuery } from "./prepare-human-grasp-search/IQuery";
import type { IRequired } from "./prepare-human-grasp-search/IRequired";
import type { IStages } from "./prepare-human-grasp-search/IStages";
import type { IStroke } from "./prepare-human-grasp-search/IStroke";
import { prepareFit } from "./prepare-human-grasp-search/prepareFit";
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
): (
  posture: IAutoMovieMotionHumanPosture,
  bend: IAutoMovieVector3,
  reusePlacements?: boolean,
) => IQuery {
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const fit: ReturnType<typeof prepareFit> = prepareFit(body, side);
  const referenceOf: ReturnType<typeof prepareHumanLimbReference> =
    prepareHumanLimbReference(limb);
  return (
    posture: IAutoMovieMotionHumanPosture,
    bend: IAutoMovieVector3,
    reusePlacements: boolean = false,
  ): IQuery => {
    // Only overlapping immutable lists at this exact posture and elbow share
    // an initial fit. Stroke keys, admissions and the winner remain per query.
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
        const grasp: IFitted = fit(
          { posture, wrist: placement.wrist, bend },
          undefined,
          !fixedPosture,
        );
        const value: ICandidate = {
          ...placement, grasp, floor: grasp.miss + placement.preference,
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

      // The better of the best so far and a candidate over the whole stroke.
      // Each stroke adds nonnegative errors to its grasp floor. Once its
      // complete score holds the required measure, an already beaten floor
      // cannot change the winner regardless of the remaining stroke keys.
      function better(
        best: IBest,
        { turn, tilt, wrist, grasp, preference }: ICandidate,
      ): IBest {
        const reference: IAutoMovieHumanLimbReference = referenceOf(grasp.pose);
        let miss: number = grasp.miss;
        let departure: number = grasp.departure;
        const keys: IAutoMovieMotionHumanGrasp.IKeyReading[] = [
          { miss: grasp.miss, judged: 0, bound: Infinity },
        ];

        // The keys are built as they are reached, so a key a candidate never
        // reaches, beaten by an earlier one, is never built.
        function lost(key: IAutoMovieMotionHumanGrasp.IKey): boolean {
          const fitted: IFitted = fit(key, reference, false);
          keys.push({
            miss: fitted.miss,
            judged: fitted.judged,
            bound: key.bound ?? Infinity,
          });
          miss = Math.max(miss, fitted.miss);
          departure = Math.max(departure, fitted.departure);
          return best.held && miss + preference >= best.least;
        }
        for (const key of stages?.before?.(wrist, grasp.shown) ?? [])
          if (lost(key)) return best;
        if (stages?.use !== undefined) {
          // A refused use is first requested after the earlier keys survive.
          const use: GraspUseReader = best.use ?? stages.use.prepare();
          if (best.use === undefined) best = { ...best, use };
          if (lost(use(grasp.shown))) return best;
        }
        for (const key of stroke?.(wrist, grasp.shown) ?? [])
          if (lost(key)) return best;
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

      // With a fixed posture and no later keys or requirements, the grasp floor
      // is the final score. Admission can stop at the first valid candidate in
      // score order. Other queries admit up front, and a general goal callback
      // still builds the wrist immediately before fitting it.
      const carryTolerance: number | undefined =
        fixedPosture && required === undefined
          ? stages?.carryTolerance
          : undefined;
      const orderedAdmission =
        carryTolerance !== undefined ||
        (fixedPosture && stroke === undefined && required === undefined && stages === undefined)
          ? admits
          : undefined;
      // The candidates left in score order, from the best so far on.
      function search(
        best: IBest,
        rest: ICandidate[],
        carried?: ReadonlyMap<ICandidate, IBest>,
      ): IBest {
        rest.sort((a: ICandidate, b: ICandidate): number => a.floor - b.floor);
        let found: IBest = best;
        for (const next of rest) {
          if (found.held && next.floor >= found.least) break;
          const tested: IBest | undefined = carried?.get(next);
          if (tested === undefined) found = better(found, next);
          else if (tested.least < found.least) found = tested;
        }
        return found;
      }
      function admitted(
        accepts: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean,
        first: ICandidate | undefined,
        rest: ICandidate[],
      ): IBest {
        rest.sort((a: ICandidate, b: ICandidate): number => a.floor - b.floor);
        // The unrestricted best grasp is used when none passes admission.
        const chosen: ICandidate | undefined =
          rest.find(({ wrist }: ICandidate): boolean => accepts(wrist)) ??
          first ??
          rest[0];
        return chosen === undefined ? start : better(start, chosen);
      }

      // A carry takes the nearest closed grasp holding every key. A miss
      // at the first key already rules that candidate out of this pass.
      // Keep the fitted arm for the fallback ranking, in the original
      // order so an equal floor still breaks ties by authored order.
      function carry(
        choices: IHumanGraspPlacement[],
        tolerance: number,
      ): IBest {
        const fitted: Map<IHumanGraspPlacement, ICandidate> = new Map();
        const tested: Map<ICandidate, IBest> = new Map();
        const order: IHumanGraspPlacement[] = [...choices].sort(
          (a: IHumanGraspPlacement, b: IHumanGraspPlacement): number =>
            Math.abs(a.turn) + Math.abs(a.tilt) - (Math.abs(b.turn) + Math.abs(b.tilt)),
        );
        for (const placement of order) {
          if (admits !== undefined && !admits(placement.wrist)) continue;
          const next: ICandidate = candidate(placement);
          fitted.set(placement, next);
          if (next.grasp.miss > tolerance) continue;
          const full: IBest = better(start, next);
          if (full.reach!.miss <= tolerance) return full;
          tested.set(next, full);
        }
        if (fitted.size === 0) return search(start, choices.map(candidate));
        const ranked: ICandidate[] = [];
        for (const placement of choices) {
          const next: ICandidate | undefined = fitted.get(placement);
          if (next !== undefined) ranked.push(next);
        }
        return search(start, ranked, tested);
      }

      // The ordinary public query fits immediately after its goal callback.
      if (!fixedPosture) {
        const found: IBest = search(start, Array.from(placements(), candidate));
        return reached(found);
      }
      const pending: IHumanGraspPlacement[] = [...placements()];
      if (pending.length === 0) return reached(start);
      function complete(found: IBest): GraspReach {
        // An arm fit already solves every coupled limb. Only an omitted
        // digit goal can leave the winning pose incomplete.
        if (posture.digits === undefined) return reached(found);
        const reach: IAutoMovieMotionHumanGrasp.IReach = found.reach!;
        return {
          ...reached(found),
          pose: fit({ posture, wrist: reach.wrist, bend }, undefined, true).pose,
        };
      }
      if (carryTolerance !== undefined) return complete(carry(pending, carryTolerance));
      const first: IHumanGraspPlacement = pending.reduce(
        (a: IHumanGraspPlacement, b: IHumanGraspPlacement): IHumanGraspPlacement =>
          a.preference <= b.preference ? a : b,
      );
      const grasp: ICandidate = candidate(first);
      // Wrist and stroke misses are nonnegative. A strict gap proves
      // this is the first item of the original stable grasp-floor sort.
      const leads: boolean = pending.every(
        (other: IHumanGraspPlacement): boolean =>
          other === first || grasp.floor < other.preference,
      );
      // The candidates after the one that leads, those the best so far has
      // already beaten left out.
      function others(best: IBest): ICandidate[] {
        return pending.flatMap((other: IHumanGraspPlacement): ICandidate[] =>
          other === first
            ? leads
              ? []
              : [grasp]
            : !best.held || other.preference < best.least
              ? [candidate(other)]
              : [],
        );
      }
      let found: IBest;
      if (orderedAdmission === undefined) {
        const led: IBest = leads ? better(start, grasp) : start;
        found = search(led, others(led));
      } else
        found =
          leads && orderedAdmission(grasp.wrist)
            ? better(start, grasp)
            : admitted(
                orderedAdmission,
                leads ? grasp : undefined,
                others(start),
              );
      return complete(found);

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
        for (const { turn, tilt } of taken.length === 0 ? pairs : taken)
          yield graspPlacement(turn, tilt, goal(turn, tilt));
      }
    };
  };
}
