import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareHumanLimbReference } from "../../posture/internal/prepareHumanLimbReference";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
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
) => IQuery {
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const fit: ReturnType<typeof prepareFit> = prepareFit(body, side);
  const referenceOf: ReturnType<typeof prepareHumanLimbReference> =
    prepareHumanLimbReference(limb);
  return (
    posture: IAutoMovieMotionHumanPosture,
    bend: IAutoMovieVector3,
  ): IQuery => {
    function candidate(placement: IPlacement): ICandidate {
      const grasp: IFitted = fit(
        { posture, wrist: placement.wrist, bend },
        undefined,
        !fixedPosture,
      );
      return { ...placement, grasp, floor: grasp.miss + placement.preference };
    }
    return (
      goal: IGoal,
      tilts: readonly number[],
      stroke: IStroke | undefined,
      turns: readonly number[],
      required?: IRequired,
      admits?: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean,
      stages?: IStages,
    ): GraspReach => {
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
        const reference: IAutoMovieHumanLimbReference = referenceOf(
          grasp.pose,
        );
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
      const orderedAdmission =
        fixedPosture && stroke === undefined && required === undefined && stages === undefined
          ? admits
          : undefined;
      // The candidates left in score order, from the best so far on.
      function search(best: IBest, rest: ICandidate[]): IBest {
        rest.sort((a: ICandidate, b: ICandidate): number => a.floor - b.floor);
        let found: IBest = best;
        for (const next of rest) {
          if (found.held && next.floor >= found.least) break;
          found = better(found, next);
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

      // The ordinary public query fits immediately after its goal callback.
      if (!fixedPosture) {
        const found: IBest = search(
          start,
          Array.from(placements(), candidate),
        );
        return reached(found);
      }
      const pending: IPlacement[] = [...placements()];
      if (pending.length === 0) return reached(start);
      const first: IPlacement = pending.reduce(
        (a: IPlacement, b: IPlacement): IPlacement =>
          a.preference <= b.preference ? a : b,
      );
      const grasp: ICandidate = candidate(first);
      // Wrist and stroke misses are nonnegative. A strict gap proves
      // this is the first item of the original stable grasp-floor sort.
      const leads: boolean = pending.every(
        (other: IPlacement): boolean =>
          other === first || grasp.floor < other.preference,
      );
      // The candidates after the one that leads, those the best so far has
      // already beaten left out.
      function others(best: IBest): ICandidate[] {
        return pending.flatMap((other: IPlacement): ICandidate[] =>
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
      const reach: IAutoMovieMotionHumanGrasp.IReach = found.reach!;
      return {
        ...reached(found),
        pose: fit({ posture, wrist: reach.wrist, bend }, undefined, true).pose,
      };

      function* placements(): IterableIterator<IPlacement> {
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

/** Prepare wrist frames in the search's turn-major order for fixed targets. */
export function prepareHumanGraspPlacements(
  turns: readonly number[],
  tilts: readonly number[],
  at: (turn: number) => (tilt: number) => IAutoMovieMotionHumanHand.IWrist,
): readonly IPlacement[] {
  return turns.flatMap((turn) => {
    const goal = at(turn);
    return tilts.map((tilt) => graspPlacement(turn, tilt, goal(tilt)));
  });
}

function graspPlacement(
  turn: number,
  tilt: number,
  wrist: IAutoMovieMotionHumanHand.IWrist,
): IPlacement {
  return { turn, tilt, wrist, preference: 0.01 * (Math.abs(turn) + Math.abs(tilt)) };
}

/*
 * One key pose fitted, at the key, its reference and whether the whole body is
 * read.
 */
function prepareFit(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  key: IAutoMovieMotionHumanGrasp.IKey,
  reference: IAutoMovieHumanLimbReference | undefined,
  full: boolean,
) => IFitted {
  const left: boolean = side === "left";
  const upperBone: AutoMovieHumanoidBone = left
    ? "leftUpperArm"
    : "rightUpperArm";
  const lowerBone: AutoMovieHumanoidBone = left
    ? "leftLowerArm"
    : "rightLowerArm";
  const handBone: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  const chain: readonly AutoMovieHumanoidBone[] = [
    upperBone,
    lowerBone,
    handBone,
  ];
  const upperPlace: number = AutoMovieEngineBoneIndex[upperBone];
  const lowerPlace: number = AutoMovieEngineBoneIndex[lowerBone];
  const handPlace: number = AutoMovieEngineBoneIndex[handBone];
  const readArm: IHumanPoseBones = preparePoseBones(body, chain);
  const readBody: IHumanPoseBones = preparePoseBones(body);
  const resolveChain: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, chain);
  const resolveBody: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);

  /*
   * The hand's characteristic length a rotation's miss is carried over,
   * millimetres.
   */
  const lever: number = 1000 * body.measure.hand;

  // One key pose fitted, its elbow left to the body (`elbow`): the pose and
  // the error the arm leaves there, in millimetres of the hand: the
  // position's miss, plus the rotation's miss carried to the hand's length
  // as an arc (the rotation in radians times the hand's characteristic
  // length, which makes a pose error dimensionally homogeneous; Angeles,
  // Fundamentals of Robotic Mechanical Systems, the characteristic length of
  // a manipulator's Jacobian). The rotation is the fit's own optimal value
  // where it reports one: the least hand error over the arm's legal
  // swivels, continuous in the key (Berge's maximum theorem), where a
  // quantity read at the chosen swivel jumps wherever two swivels trade
  // places. The elbow's departure from `bend` is measured for the report and
  // costs nothing.
  return (
    key: IAutoMovieMotionHumanGrasp.IKey,
    reference: IAutoMovieHumanLimbReference | undefined,
    full: boolean,
  ): IFitted => {
    // A key another action asks is fitted as that action fits its pose:
    // its own goal, on its own arm solution, not the grasp's.
    const anchored: IAutoMovieHumanLimbReference | undefined =
      key.reference === false ? undefined : reference;
    const partial: boolean = !full && key.judge === undefined;
    const goal: IAutoMovieHumanLimbGoal = {
      ...(key.goal ?? {
        point: key.wrist.point,
        rotation: key.wrist.rotation,
        bend: key.bend,
        elbow: "strain",
      }),
      ...(anchored === undefined ? {} : { reference: anchored }),
    };
    const resolved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = (
      partial ? resolveChain : resolveBody
    )({
      ...key.posture,
      limbs: left
        ? { ...key.posture.limbs, leftArm: goal }
        : { ...key.posture.limbs, rightArm: goal },
    });
    const pose: IAutoMoviePose = resolved.pose;
    const bones: IAutoMovieResolvedBones = partial
      ? readArm(pose)
      : readBody(pose);
    const hand: IAutoMovieResolvedBone = bones[handPlace]!;

    // The reports: the elbow's departure from the hint and the hand's
    // rotation error where the solver reports none.
    const departure: number = departureOf(
      bones[upperPlace]!.worldPosition,
      bones[lowerPlace]!.worldPosition,
      hand.worldPosition,
      key.bend,
    );
    const dot: number = Math.min(
      1,
      Math.abs(
        hand.worldRotation.x * key.wrist.rotation.x +
          hand.worldRotation.y * key.wrist.rotation.y +
          hand.worldRotation.z * key.wrist.rotation.z +
          hand.worldRotation.w * key.wrist.rotation.w,
      ),
    );
    return {
      pose,
      shown: { point: hand.worldPosition, rotation: hand.worldRotation },
      miss:
        ((((left ? resolved.values.leftArm : resolved.values.rightArm)
          ?.error ?? angle(dot)) *
          Math.PI) /
          180) *
          lever +
        1000 *
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              hand.worldPosition,
              key.wrist.point,
            ),
          ),
      departure,
      judged: key.judge === undefined ? 0 : key.judge(bones),
    };
  };
}

/*
 * A turn and a tilt tried, degrees.
 */
interface IPair {
  turn: number;
  tilt: number;
}

/*
 * The best candidate so far: its reach, its cost, whether it holds the required
 * measure and that measure.
 */
interface IBest {
  reach: IAutoMovieMotionHumanGrasp.IReach | undefined;
  least: number;
  held: boolean;
  nearest: number;
  use: GraspUseReader | undefined;
}

/* Keep the use reader only after the search has reached its key. */
function reached({ reach, use }: IBest): GraspReach {
  return reach === undefined || use === undefined ? reach! : { ...reach, use };
}

/*
 * The wrist frame and the nonnegative angle cost before any arm fit.
 */
interface IPlacement {
  turn: number;
  tilt: number;
  wrist: IAutoMovieMotionHumanHand.IWrist;
  preference: number;
}

/*
 * A fitted placement whose grasp error bounds every subsequent stroke.
 */
interface ICandidate extends IPlacement {
  grasp: IFitted;
  floor: number;
}

/*
 * A query's stroke keys, built lazily from the asked and the displayed grasp
 * wrists.
 */
type IStroke = (
  wrist: IAutoMovieMotionHumanHand.IWrist,
  shown: IAutoMovieMotionHumanHand.IWrist,
) => Iterable<IAutoMovieMotionHumanGrasp.IKey>;

type GraspUseReader = (
  shown: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieMotionHumanGrasp.IKey;

interface IStages {
  before?: IStroke;
  use?: { read: GraspUseReader | undefined; prepare: () => GraspUseReader };
}

type GraspReach = IAutoMovieMotionHumanGrasp.IReach & {
  use?: GraspUseReader;
};

/*
 * What a grip must hold before its cost counts: a measure and its upper bound,
 * in the caller's unit.
 */
interface IRequired {
  /*
   * Largest accepted value of the measure.
   */
  bound: number;
  /*
   * The measure of a candidate's per-key errors, judgements and declared
   * bounds.
   */
  measure: (keys: readonly IAutoMovieMotionHumanGrasp.IKeyReading[]) => number;
}

/*
 * One search: goal of a turn and a tilt, the tilts, the stroke, the turns, the
 * required measure and the admission.
 */
type IQuery = (
  goal: IGoal,
  tilts: readonly number[],
  stroke: IStroke | undefined,
  turns: readonly number[],
  required?: IRequired,
  admits?: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean,
  stages?: IStages,
) => GraspReach;

type IGoal =
  | ((turn: number, tilt: number) => IAutoMovieMotionHumanHand.IWrist)
  | readonly IPlacement[];

/*
 * The displayed result and scalar reports of one key fit.
 */
interface IFitted {
  /*
   * The canonical pose after all coupled limb and digit fits.
   */
  pose: IAutoMoviePose;

  /*
   * The displayed wrist frame, world metres and rest-relative rotation.
   */
  shown: IAutoMovieMotionHumanHand.IWrist;

  /*
   * The wrist's position error plus the hand's rotation error carried as an arc
   * over the hand's length, millimetres.
   */
  miss: number;

  /*
   * The elbow's turn from the hint about the shoulder-to-wrist line, degrees.
   */
  departure: number;

  /*
   * The key's own judgement, or zero when it declares none.
   */
  judged: number;
}

/*
 * The elbow's turn from the key's hint about the shoulder-to-wrist line,
 * degrees; 0 when either side is degenerate.
 */
function departureOf(
  shoulder: IAutoMovieVector3,
  elbow: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
  bend: IAutoMovieVector3,
): number {
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    wrist,
    shoulder,
  );
  const span: number = AutoMovieEngineVector3.dot(line, line);
  const shownSide: IAutoMovieVector3 = radial(
    AutoMovieEngineVector3.subtract(elbow, shoulder),
    line,
    span,
  );
  const hintSide: IAutoMovieVector3 = radial(
    AutoMovieEngineVector3.subtract(bend, shoulder),
    line,
    span,
  );
  const sides: number =
    AutoMovieEngineVector3.length(shownSide) *
    AutoMovieEngineVector3.length(hintSide);
  return sides > 1e-12
    ? (Math.acos(
        Math.max(
          -1,
          Math.min(1, AutoMovieEngineVector3.dot(shownSide, hintSide) / sides),
        ),
      ) *
        180) /
        Math.PI
    : 0;
}

/*
 * An offset less its part along a line; the offset itself for a line of no
 * length.
 */
function radial(
  from: IAutoMovieVector3,
  line: IAutoMovieVector3,
  span: number,
): IAutoMovieVector3 {
  return span > 0
    ? AutoMovieEngineVector3.subtract(
        from,
        AutoMovieEngineVector3.scale(
          line,
          AutoMovieEngineVector3.dot(from, line) / span,
        ),
      )
    : from;
}

/*
 * The rotation angle, degrees, of a unit quaternion whose absolute dot with the
 * asked one is `dot`.
 */
function angle(dot: number): number {
  return (2 * Math.acos(dot) * 180) / Math.PI;
}
