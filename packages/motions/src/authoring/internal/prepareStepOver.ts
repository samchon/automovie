import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStep,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { placeHumanKeys } from "../../internal/prepared-tracks/placeHumanKeys";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../../internal/prepared-tracks/prepareHumanRootTrack";
import type { HumanObstacle } from "../../everyday/internal/HumanObstacle";
import { prepareHumanObstacle } from "../../everyday/internal/prepareHumanObstacle";
import { stepOver } from "../../everyday/internal/stepOver";
import { stepOverPath } from "../../everyday/internal/stepOverPath";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedRotation } from "../../internal/prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../internal/prepared-track-sampling/prepareReadPreparedVector";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";

export namespace prepareStepOver {
  /** Time the two nominal swings by the crossing's existing leg-length law. */
  export function measureStepOver(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IMeasureOver,
  ): IAutoMovieMotionHumanStep.IOverMeasure {
    readObstacle(context, props.obstacle);
    const { leading, trailing }: stepOverPath.IClock = stepOverPath.measure(
      context.body.measure.hipHeight,
    );
    return {
      lead: leading.end - leading.start,
      trail: trailing.end - trailing.start,
    };
  }

  /** Prepare the authored crossing from the existing obstacle and swing laws. */
  export function prepare<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    { phases, times, obstacle: subject, lead, onto }: IAutoMovieMotionHumanStep.IOver<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = phases.time(times.leadToeOff);
    const leadLand: number = phases.time(times.leadContact);
    const trailLift: number = phases.time(times.trailToeOff);
    const end: number = phases.time(times.trailContact);
    if (!(0 <= start && start < leadLand && leadLand <= trailLift &&
      trailLift < end && end <= phases.end))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "times",
        value: end,
        reason: "the two positive swing windows must be ordered without overlap inside the phases",
        fix: "place lead toe-off, lead contact, trail toe-off and trail contact in that order",
      });
    if (context.entry.base.kind !== "standing" ||
      !context.entry.feet.left.planted || !context.entry.feet.right.planted)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: context.entry.base.kind,
        reason: "the crossing needs a standing entry with both feet planted",
        fix: "stand before stepping over the obstacle",
      });
    const clock: stepOverPath.IClock = {
      duration: phases.end,
      leading: { start, end: leadLand },
      trailing: { start: trailLift, end },
    };
    const obstacle: HumanObstacle.IObstacle = readObstacle(context, subject);
    const plan: stepOver.IPrepared = stepOver.plan(
      {
        ...context,
        params: {
          obstacle: subject,
          ...(lead === undefined ? {} : { lead }),
          ...(onto === undefined ? {} : { onto }),
        },
      },
      clock,
      obstacle,
    );
    return prepareHumanPart({
      tracks: prepareTracks(context, plan, [
        0,
        start,
        (start + leadLand) / 2,
        leadLand,
        trailLift,
        (trailLift + end) / 2,
        end,
        phases.end,
      ]),
      events: plan.events,
      contacts: plan.contacts,
      ends: { kind: "standing" },
    });
  }

  /** Read the fixed obstacle at placement, translating a missing prop refusal. */
  function readObstacle(
    context: IAutoMovieMotionHumanActionContext,
    subject: string,
  ): HumanObstacle.IObstacle {
    let read: IAutoMovieMotionHumanPropReader;
    try {
      read = context.prop(subject);
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal) ||
        error.kind !== "affordance" || error.value !== subject)
        throw error;
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "obstacle",
        value: subject,
        feasible: error.feasible,
        reason: error.reason,
        fix: error.fix,
      });
    }
    if (read.prop.fixed !== true || read.prop.motion !== undefined ||
      read.prop.hasArticulations === true)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "obstacle",
        value: subject,
        reason: "the crossing needs an obstacle that keeps its pose across both swings",
        fix: "use fixed obstacle geometry",
      });
    return prepareHumanObstacle({ offset: context.offset, prop: () => read }, subject)(
      context.entry.posture.root,
    );
  }

  /*
   * Fit the legacy clearance corrections before playback. The fitted curves
   * are checked in world ankle position and attitude and in the rig origin and
   * toe angles, with event and contact knots fixed (AutoKnots, see placeHumanKeys).
   */
  function prepareTracks(
    context: IAutoMovieMotionHumanActionContext,
    plan: stepOver.IPrepared,
    required: readonly number[],
  ): IAutoMovieMotionHumanPreparedTrack[] {
    // A clearance retry changes only part of the lead swing. Reuse every
    // pose at a second whose prepared height and toe curve have not changed.
    const source: stepOver.ITrackSource = plan.prepareTrackSource();
    const postures: Map<number, ICachedPosture> = new Map();
    function read(time: number): IAutoMovieMotionHumanPosture {
      const revision: number = source.revision(time);
      const previous: ICachedPosture | undefined = postures.get(time);
      if (previous !== undefined && previous.revision === revision)
        return previous.posture;
      const posture: IAutoMovieMotionHumanPosture = source.read(time);
      postures.set(time, { revision, posture });
      return posture;
    }
    let lastFit: ITrackFit | undefined;
    let latest: ((t: number, terms?: IFitError[]) => number) | undefined;
    let times: number[];
    let anchors: readonly number[] = [...new Set(required)];
    for (;;) {
      try {
        times = placeHumanKeys({
          times: anchors,
          error: (times: readonly number[]) => {
            anchors = times;
            const keys: readonly IKey[] = keyPostures(read, times);
            const previous: ITrackFit | undefined = lastFit;
            const reusable: ITrackFit | undefined =
              previous !== undefined &&
              previous.times.length === times.length &&
              times.every((time, i) => time === previous.times[i])
                ? previous
                : undefined;
            // On the same grid, a lead correction cannot change the pelvis or
            // the opposite foot. Their prepared readers already fit these keys.
            const root: (t: number) => IAutoMovieVector3 =
              reusable?.root ?? prepareVector(keys, (posture) => posture.root);
            const left: ReturnType<typeof prepareFootRead> =
              reusable !== undefined && source.lead !== "left"
                ? reusable.left
                : prepareFootRead(keys, "left");
            const right: ReturnType<typeof prepareFootRead> =
              reusable !== undefined && source.lead !== "right"
                ? reusable.right
                : prepareFootRead(keys, "right");
            lastFit = { times: [...times], root, left, right };
            latest = (t, terms): number => {
              const posture: IAutoMovieMotionHumanPosture = read(t);
              const pelvis: number = positionError(root(t), posture.root);
              terms?.push({ part: "pelvis position", ratio: pelvis });
              return Math.max(pelvis, left(t, posture, terms), right(t, posture, terms));
            };
            return latest;
          },
        });
        break;
      } catch (error) {
        if (source.refine(error)) continue;
        if (
          !(error instanceof AutoMovieMotionHumanRefusal) ||
          error.kind !== "parameter" ||
          error.axis !== "to" ||
          typeof error.value !== "number" ||
          latest === undefined
        )
          throw error;
        const terms: IFitError[] = [];
        latest(error.value, terms);
        const worst: IFitError = terms.reduce((a, b) => (b.ratio > a.ratio
          ? b
          : a));
        const toeTimes: readonly number[] | undefined = worst.toeSide === undefined
          ? undefined
          : source.stabilizeToes(worst.toeSide);
        if (toeTimes !== undefined) {
          anchors = [...new Set([...required, ...toeTimes])].sort((a, b) => a - b);
          continue;
        }
        throw new AutoMovieMotionHumanRefusal({
          ...error,
          reason: `${error.reason} (${worst.part} at ${error.value.toFixed(6)} s${worst.detail ?? ""})`,
        });
      }
    }
    const keys: readonly IKey[] = keyPostures(read, times);
    const window: { start: number; end: number } = { start: 0, end: plan.end };
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(
        context.body,
        context.entry.pose,
      );
    const poses: readonly IAutoMoviePose[] = keys.map(
      ({ posture }): IAutoMoviePose => display({ ...posture, limbs: {} }),
    );
    return [
      prepareHumanRootTrack({
        ...window,
        position: vectorKeys(keys, (posture) => posture.root),
        rotation: rotationKeys(keys, humanPostureHeading),
      }),
      ...JOINTS.map((bone) => prepareHumanJointTrack({
        ...window, bone, blend: "replace",
        angles: vectorKeys(keys, (posture) => angles(posture, bone)),
      })),
      ...SIDES.map((side) => prepareHumanLimbTrack({
        ...window,
        body: context.body,
        limb: `${side}Leg`,
        command: "AutoMovieMotionHumanStep.over",
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: keys.map(({ type, time, posture }, index): IHumanLimbKey => ({
          type, time, goal: goal(posture, side), pose: poses[index]!,
        })),
      })),
    ];
  }

  function prepareFootRead(
    keys: readonly IKey[],
    side: AutoMovieHumanSide,
  ): (t: number, posture: IAutoMovieMotionHumanPosture, terms?: IFitError[]) => number {
    const position: (t: number) => IAutoMovieVector3 =
      prepareVector(keys, (p) => goal(p, side).point);
    const rotation: (t: number) => IAutoMovieQuaternion = prepareReadPreparedRotation(
      prepareHumanCurve({
        type: "rotation",
        keys: rotationKeys(keys, (p) => goal(p, side).rotation),
      }),
    );
    const bone: Joint = `${side}Toes`;
    const toes: (t: number) => IAutoMovieVector3 = prepareVector(keys, (p) =>
      angles(p, bone),
    );
    return (t: number, posture: IAutoMovieMotionHumanPosture, terms?: IFitError[]): number => {
      const limb: IGoal = goal(posture, side);
      const ankle: number = positionError(position(t), limb.point);
      const attitude: number = (AutoMovieEngineQuaternion.angle(rotation(t), limb.rotation) * 180) /
        Math.PI / AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
      const authored: IAutoMovieVector3 = angles(posture, bone);
      const fitted: IAutoMovieVector3 = toes(t);
      const digits: number = AutoMovieEngineVector3.distance(fitted, authored) /
        AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
      terms?.push(
        { part: `${side} ankle position`, ratio: ankle },
        { part: `${side} foot attitude`, ratio: attitude },
        {
          part: `${side} toes`,
          ratio: digits,
          toeSide: side,
          detail: `, curve ${fitted.x.toFixed(3)} deg, path ${authored.x.toFixed(3)} deg`,
        },
      );
      return Math.max(ankle, attitude, digits);
    };
  }

  function positionError(actual: IAutoMovieVector3, target: IAutoMovieVector3): number {
    return AutoMovieEngineVector3.distance(actual, target) / AutoMovieEngineFilmTolerance.REFINEMENT;
  }

  function prepareVector(keys: readonly IKey[], value: Vector): (t: number) => IAutoMovieVector3 {
    return prepareReadPreparedVector(
      prepareHumanCurve({ type: "vector", keys: vectorKeys(keys, value) }),
    );
  }

  function vectorKeys(keys: readonly IKey[], value: Vector): AutoMovieEngineMotionKeyCurve.IVectorKey[] {
    return keys.map(({ type, time, posture }) => ({
      type,
      time,
      value: value(posture),
    }));
  }

  function rotationKeys(
    keys: readonly IKey[],
    value: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieQuaternion,
  ): AutoMovieEngineMotionKeyCurve.IRotationKey[] {
    return keys.map(({ type, time, posture }) => ({
      type,
      time,
      value: value(posture),
    }));
  }

  function keyPostures(read: IAutoMovieMotionHumanActionPlan.Read, times: readonly number[]): IKey[] {
    return times.map(
      (time, index): IKey => ({
        type: index === 0 || index === times.length - 1 ? "stop" : "pass",
        time,
        posture: read(time),
      }),
    );
  }

  function goal(posture: IAutoMovieMotionHumanPosture, side: AutoMovieHumanSide): IGoal {
    const goal: IAutoMovieHumanLimbGoal = posture.limbs[`${side}Leg`]!;
    return { ...goal, rotation: goal.rotation! };
  }

  function angles(posture: IAutoMovieMotionHumanPosture, bone: Joint): IAutoMovieVector3 {
    const [x, y, z] = posture.joints[bone] ?? [0, 0, 0];
    return { x, y, z };
  }

  interface IKey {
    type: "stop" | "pass";
    time: number;
    posture: IAutoMovieMotionHumanPosture;
  }

  interface ICachedPosture {
    revision: number;
    posture: IAutoMovieMotionHumanPosture;
  }

  interface ITrackFit {
    times: readonly number[];
    root: (t: number) => IAutoMovieVector3;
    left: ReturnType<typeof prepareFootRead>;
    right: ReturnType<typeof prepareFootRead>;
  }

  interface IFitError {
    part: string;
    ratio: number;
    detail?: string;
    toeSide?: AutoMovieHumanSide;
  }

  type IGoal = IHumanLimbKey["goal"];
  type Vector = (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3;
  type Joint = "spine" | "chest" | "leftToes" | "rightToes";
  const JOINTS: readonly Joint[] = ["spine", "chest", "leftToes", "rightToes"];
  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
}
