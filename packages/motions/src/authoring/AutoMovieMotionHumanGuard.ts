import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_STANCE_BOUNCE } from "../compose/internal/HUMAN_STANCE_BOUNCE";
import { HUMAN_STANCE_RATE } from "../compose/internal/HUMAN_STANCE_RATE";
import { HUMAN_STANCE_STAY } from "../compose/internal/HUMAN_STANCE_STAY";
import { HUMAN_STANCE_TUCK } from "../compose/internal/HUMAN_STANCE_TUCK";
import { HUMAN_STANCE_TURN } from "../compose/internal/HUMAN_STANCE_TURN";
import { motionHumanChannel } from "../compose/internal/motionHumanChannel";
import { prepareHumanFootSwing } from "../compose/internal/prepareHumanFootSwing";
import { prepareHumanGuard } from "../compose/internal/prepareHumanGuard";
import { prepareHumanStanceFeet } from "../compose/internal/prepareHumanStanceFeet";
import { prepareHumanStanceSink } from "../compose/internal/prepareHumanStanceSink";
import type { IHumanLegKey } from "../internal/prepared-tracks/IHumanLegKey";
import type { IHumanPathKey } from "../internal/prepared-tracks/IHumanPathKey";
import { prepareHumanCurve } from "../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanGoalLimb } from "../internal/action-preparation/prepareHumanGoalLimb";
import { prepareHumanJointTrack } from "../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLegTrack } from "../internal/prepared-tracks/prepareHumanLegTrack";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { prepareHumanPathKeys } from "../internal/prepared-tracks/prepareHumanPathKeys";
import { prepareHumanRootTrack } from "../internal/prepared-tracks/prepareHumanRootTrack";
import {
  prepareHumanStopScalarCurve,
} from "../internal/prepared-tracks/prepareHumanStopScalarCurve";
import { prepareSwingAnkle } from "../internal/action-preparation/prepareSwingAnkle";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { preparePlacePreparedBone } from "../perform/internal/preparePlacePreparedBone";
import { prepareReadPreparedRotation } from "../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../perform/internal/prepareReadPreparedVector";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { prepareFitHumanLimb } from "../posture/internal/prepareFitHumanLimb";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "./AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "./AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanStep } from "./AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import type { IHumanShownGoalKey } from "../internal/prepared-tracks/IHumanShownGoalKey";

/**
 * A fighter's guard: the fighting stance taken and read, and the gloves held
 * at the guard. Both fists stand at their ear's height, a short distance
 * ahead of the jaw, the rear one outside its ear and the lead one before its
 * own shoulder (the boxing, MMA and Muay Thai guards); a boxing guard carries
 * them nearer, between jaw and ear height.
 *
 * The glove places are read on the body's own face and arms, so they scale
 * with any stature.
 */
export namespace AutoMovieMotionHumanGuard {
  /**
   * Prepare a step phrase in the entry's guard stance, including the held
   * guard and the exchange of support between the near and far feet.
   *
   * The step geometry follows the stance line, as in the IBA coaching manual,
   * pp. 36 to 39. The default length and period are read once. In a turn
   * without travel, the lead foot pivots unless the phrase changes its lead.
   *
   * @param context The occurrence and the authored steps.
   * @returns The phrase's phases, entry base and prepared parts.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for a nonpositive or
   *   fractional step count, a turn outside ±90 degrees per step, or a length
   *   outside the stance length. A zero length needs a turn or a lead change.
   */
  export function prepareStep(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStep.IParams>,
  ): IAutoMovieMotionHumanAuthoring.IPrepare {
    const p: IAutoMovieMotionHumanStep.IParams = context.params;
    const count: number = AutoMovieMotionHumanRefusal.Bound.whole(
      "steps",
      p.steps ?? 1,
    );
    const turn: number = p.turn ?? 0;
    AutoMovieMotionHumanRefusal.Bound.within(
      "turn",
      turn,
      -90 * count,
      90 * count,
      "deg",
    );
    const stood: IAutoMovieMotionHumanGuard.IStance = stance(context);
    const lead: AutoMovieHumanSide = stood.lead;
    const forward: IAutoMovieVector3 = stood.line;
    const left: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      { x: 0, y: 1, z: 0 },
      forward,
    );
    const swap: boolean = p.lead !== undefined && p.lead !== lead;
    const transition: boolean = turn !== 0 || swap;
    const share: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
      context,
      { key: "step.stanceShare" },
    );
    const length: number = p.length ?? (transition ? 0 : share.value * stood.length);
    AutoMovieMotionHumanRefusal.Bound.within(
      "length",
      length,
      0,
      stood.length,
      "m",
      transition ? undefined : "minimum",
    );
    const period: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
      context,
      { key: "step.period" },
    );
    const phases: IAutoMovieMotionHumanPhases<"lift" | "follow" | "rest" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "lift", length: period.value / 2, event: false },
          { name: "follow", length: period.value / 2, event: false },
          ...(count === 1
            ? []
            : [{ name: "rest" as const, length: (count - 1) * period.value, event: false }]),
        ],
      });
    const unit: IAutoMovieVector3 =
      p.direction === "forward"
        ? forward
        : p.direction === "back"
          ? AutoMovieEngineVector3.scale(forward, -1)
          : p.direction === "left"
            ? left
            : AutoMovieEngineVector3.scale(left, -1);
    const pivot: AutoMovieHumanSide | undefined =
      length === 0 && turn !== 0 && !swap ? lead : undefined;
    const step: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanStep.shuffle(context, {
        phases,
        travel: AutoMovieEngineVector3.scale(unit, length),
        start: "lift",
        end: "follow",
        follow: {
          type: "step",
          start: "follow",
          end: count === 1 ? "end" : "rest",
        },
        count,
        turn: turn / count,
        ...(pivot === undefined ? {} : { pivot }),
        ...(p.lead === undefined ? {} : { lead: p.lead }),
      });
    return {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        step,
        hold(AutoMovieMotionHumanAuthoring.over(context, [step]), {
          phases,
          start: "start",
          end: "end",
          lead,
          ...(p.guard === undefined ? {} : { style: p.guard }),
        }),
        prepareHumanPart({ defaults: [share.use, period.use] }),
      ],
    };
  }

  /**
   * The fighting stance taken from whatever the performer stands in and
   * held: each foot steps to its stance place in turn, the rear first so the
   * lead foot stays a support (a foot the entry leaves in the air first), the
   * root sinks over the stance's middle until both knees flex 32 degrees and
   * turns the lead shoulder 30 degrees forward of the line, the chin tucks 12
   * degrees and the head turns back to the line; then, held, the root bounces
   * a third of its sink twice a second.
   *
   * Use it to set a fighter in a stance before an exchange (a guard, an on
   * guard, a squared-up stage fight); the gloves are `hold`'s. The stance is
   * 1.2 shoulder widths long with each foot on its hip's track, the lead toe
   * 15 degrees toward the body's turn and the rear toe 45 degrees out (IBA
   * coaching manual pp. 34 to 39). A foot within 1 cm of its place stays
   * planted. The line faces `facing` when given, read at `from`; else a
   * staggered entry keeps its line from the rear foot to the lead, and a
   * square one faces its heading.
   *
   * The stance is keyed on the body the action is entered with. The root
   * moves from the entry to the stance's middle, sunk and turned, on the
   * minimum-jerk curve over `[from, to]` (Flash and Hogan 1985), with the
   * neck and the head; held, it is keyed at each top and bottom of the
   * bounce, a quarter of its period apart, each at rest. A swinging foot
   * keeps `step.clearance` at its sole's highest point above its ground path.
   * Its knee keeps the prepared ankle rotation as the root turns and sinks.
   *
   * Result: a root track, added neck and head joint tracks and each moving
   * leg's limb track, from `from` to `until`; each moving foot's plants
   * before it lifts and after it lands. It reads `step.clearance`.
   *
   * Refusals: `parameter` when `to` does not come after `from`, or `until`
   * before `to` (axis `to` or `until`), or when the swing cannot be refined
   * to the film bounds within its window (axis `to`).
   *
   * Variation: none; the body's measures decide the stance. The bounce's
   * height and rate are provisional (missing: a measured bounce).
   *
   * Source: the stance's length and foot angles of the IBA coaching manual,
   * pp. 34 to 39.
   *
   * @param context The occurrence's context, whose entry stands the feet.
   * @param props The phases, the window, the lead, the facing and the bounce.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as above.
   */
  export function take<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGuard.ITake<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const formed: number = props.phases.time(props.end);
    const end: number =
      props.holdEnd === undefined
        ? props.phases.end
        : props.phases.time(props.holdEnd);
    if (formed <= start || end < formed)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: formed <= start ? "to" : "until",
        value: formed <= start ? props.end : props.holdEnd,
        feasible: {
          kind: "range",
          minimum: formed <= start ? start : formed,
          maximum: null,
          unit: "s",
          ...(formed <= start ? { open: "minimum" as const } : {}),
        },
        reason: `the stance forms from ${start} s to ${formed} s and holds to ${end} s`,
        fix: "set the stance after it starts forming, and hold it no shorter than that",
      });
    const read: IAutoMovieMotionHumanGuard.IStance = stance(context);
    const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
    const line: number =
      props.facing !== undefined
        ? heading(
            AutoMovieEngineVector3.subtract(
              AutoMovieMotionHumanFrame.prepareAt(context, {
                target: props.facing,
              })(start).position,
              entry.posture.root,
            ),
            entry.posture.yaw,
          )
        : heading(read.line, entry.posture.yaw);
    const clearance: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
      context,
      { key: "step.clearance" },
    );
    const lead: AutoMovieHumanSide = props.lead ?? read.lead;
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(entry.feet.left.ankle, entry.feet.right.ankle),
      0.5,
    );
    const placed: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
      prepareHumanStanceFeet(context.body, lead)(line, centre);
    const turned: number =
      line + (lead === "left" ? -HUMAN_STANCE_TURN : HUMAN_STANCE_TURN);
    const stood: IStood = {
      entry: entry.posture,
      start,
      end: formed,
      centre,
      height: prepareHumanStanceSink(context.body)(centre, turned, {
        left: placed.left.ankle,
        right: placed.right.ankle,
      }),
      turn: AutoMovieEngineMath.wrapDegrees(turned - entry.posture.yaw),
      facing: Math.max(
        -60,
        Math.min(60, 0.5 * AutoMovieEngineMath.wrapDegrees(turned - line)),
      ),
      bounce: props.bounce ?? true,
    };
    const stoodAt: (t: number) => IAutoMovieMotionHumanPosture =
      prepareStoodAt(stood);
    const window: { start: number; end: number } = { start, end };
    const closing: readonly number[] = end > formed ? [end] : [];
    const rest: readonly IStoodKey[] = [
      start,
      formed,
      ...bounces(formed, end, stood.bounce),
      ...closing,
    ].map((time: number): IStoodKey => ({ time, posture: stoodAt(time) }));
    const root: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack({
      ...window,
      position: rest.map(
        (key: IStoodKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type: "stop",
          time: key.time,
          value: key.posture.root,
        }),
      ),
      rotation: rest.map(
        (key: IStoodKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: "stop",
          time: key.time,
          value: humanPostureHeading(key.posture),
        }),
      ),
    });
    const held: readonly IStoodKey[] = [start, formed, ...closing].map(
      (time: number): IStoodKey => ({ time, posture: stoodAt(time) }),
    );
    const head: IAutoMovieMotionHumanPreparedTrack[] = TURNED.map(
      ({ bone, angles }): IAutoMovieMotionHumanPreparedTrack => {
        const [f, a, w] = angles(entry.posture) ?? [0, 0, 0];
        return prepareHumanJointTrack({
          ...window,
          bone,
          blend: "add",
          angles: held.map(
            (key: IStoodKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const [g, b, u] = angles(key.posture) ?? [0, 0, 0];
              return {
                type: "stop",
                time: key.time,
                value: { x: g - f, y: b - a, z: u - w },
              };
            },
          ),
        });
      },
    );
    // The rear foot steps first so the lead stays a support, unless the entry
    // leaves a foot in the air, which lands first.
    const airborne: AutoMovieHumanSide | undefined = !entry.feet.left.planted
      ? "left"
      : !entry.feet.right.planted
        ? "right"
        : undefined;
    const first: AutoMovieHumanSide =
      airborne ?? (lead === "left" ? "right" : "left");
    const middle: number = (start + formed) / 2;
    const opening: IGuardSwing = { start, end: middle };
    const latter: IGuardSwing = { start: middle, end: formed };
    const feet: readonly (IGuardFoot & { step: IGuardSwing })[] = [
      {
        side: "left",
        leaves: entry.feet.left,
        lands: placed.left,
        step: first === "left" ? opening : latter,
      },
      {
        side: "right",
        leaves: entry.feet.right,
        lands: placed.right,
        step: first === "left" ? latter : opening,
      },
    ];
    const planned: readonly IGuardFoot[] = feet.map(
      ({ side, leaves, lands, step }): IGuardFoot =>
        !leaves.planted ||
        AutoMovieEngineVector3.distance(leaves.ankle, lands.ankle) >
          HUMAN_STANCE_STAY
          ? { side, leaves, lands, step }
          : { side, leaves, lands: leaves },
    );
    const duration: number = props.phases.end;
    return prepareHumanPart({
      tracks: [
        root,
        ...head,
        ...planned.map(
          (foot: IGuardFoot): IAutoMovieMotionHumanPreparedTrack =>
            prepareGuardFoot(context, foot, root, clearance.value),
        ),
      ],
      contacts: planned.flatMap(
        ({ side, step }): IAutoMovieMotionHumanPreparedContact[] => [
          ...(step === undefined || side === airborne || step.start <= 0
            ? []
            : [
                {
                  part: `${side}Foot` as const,
                  kind: "plant" as const,
                  start: 0,
                  end: step.start / duration,
                  support: { kind: "ground" as const },
                },
              ]),
          {
            part: `${side}Foot`,
            kind: "plant",
            start: (step?.end ?? 0) / duration,
            end: 1,
            support: { kind: "ground" },
          },
        ],
      ),
      defaults: [clearance.use],
    });
  }

  /**
   * Both gloves, or the named ones, at the guard over a window.
   *
   * Use it for every striking act's non-striking hand and for footwork and
   * stances that keep the guard; a striking hand leaves the guard with
   * `AutoMovieMotionHumanReach.strike` or `AutoMovieMotionHumanWeapon.strike`
   * outside the window it holds here.
   *
   * The fist continues the forearm, with the elbow below and ahead of the
   * shoulder. Bind the stance or step with `AutoMovieMotionHumanAuthoring.over`.
   * When `ready` is supplied, the gloves move from the displayed entry over
   * the forming part of the window.
   * Fit the entered guard once on a steady body. Fit at the authored head and
   * trunk keys when their shape changes. The hand's prepared track follows
   * the displayed head between keys.
   *
   * Result: a limb track per held arm, from the opening to the closing
   * instant. No event, no defaults.
   *
   * Refusals: `parameter` when the window does not close after it opens (axis
   * `to`), or when `sides` names no arm (axis `sides`); a place the arm
   * cannot take refuses with the limb fit's kind, its axis under `keys[i]`.
   *
   * Variation: none; the body's face and arms decide the places.
   *
   * Source: the boxing, MMA and Muay Thai guards of coaching texts, placed so
   * staged punches and kicks between two guards meet the gloves where a real
   * guard is struck.
   *
   * @param context The occurrence's context, whose entry feet decide the
   *   default lead.
   * @param props The phases, the window, the lead, the style and the arms.
   * @returns The part: one limb track per held arm.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as above.
   */
  export function hold<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGuard.IHold<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    const ready: number =
      props.ready === undefined ? start : props.phases.time(props.ready);
    if (end <= start)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.end,
        feasible: {
          kind: "range",
          minimum: start,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `the guard ends at ${end} s, not after it starts at ${start} s`,
        fix: "end the guard at an instant after the one it starts at",
      });
    AutoMovieMotionHumanRefusal.Bound.within("ready", ready, start, end, "s");
    const sides: readonly AutoMovieHumanSide[] = props.sides ?? ["left", "right"];
    if (sides.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "sides",
        value: sides,
        reason: "the guard holds no arm",
        fix: "name at least one arm, or hold both by leaving sides out",
      });
    const beneath: readonly IAutoMovieMotionHumanPreparedPart[] =
      context.beneath ?? [];
    const read: (time: number) => IAutoMovieMotionHumanPosture =
      beneath.length === 0
        ? (): IAutoMovieMotionHumanPosture => context.entry.posture
        : prepareHumanBeneath(context, props.phases.end);
    const guard: ReturnType<typeof prepareHumanGuard> = prepareHumanGuard(
      context.body,
      props.lead ?? stance(context).lead,
      props.style,
    );
    const resolve: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
      AutoMovieMotionHumanPose.prepareResolve(context, context.entry.pose);
    const keys: readonly IGuardKey[] = guardFitTimes(beneath, start, end).map(
      (time: number): IGuardKey => {
        const posture: IAutoMovieMotionHumanPosture = {
          ...read(time),
          limbs: {},
        };
        return {
          type: time === start || time === end ? "stop" : "pass",
          time,
          posture,
          pose: resolve(posture),
          goals: guard(posture),
        };
      },
    );
    const weight: IAutoMovieMotionHumanPreparedCurve | undefined = ready === start
      ? undefined
      : prepareHumanStopScalarCurve(
          { type: "stop", time: start, value: 0 },
          { type: "stop", time: ready, value: 1 },
        );
    return prepareHumanPart({
      tracks: sides.map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedTrack => {
          const limb: "leftArm" | "rightArm" = `${side}Arm`;
          const fit: ReturnType<typeof prepareFitHumanLimb> =
            prepareFitHumanLimb(context.body, limb);
          const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanGoalLimb(
            context,
            limb,
            beneath.length === 0
              ? undefined
              : context.body.surfaces.regions.face.bone,
            keys.map(
                (key: IGuardKey, index: number): IHumanShownGoalKey => {
                  context.work?.({
                    kind: "fit",
                    operation: "fitHumanLimb",
                    command: "AutoMovieMotionHumanGuard.hold",
                  });
                  try {
                    const fitted: IAutoMovieSeededChainFit = fit(
                      key.pose,
                      key.goals[limb],
                      [],
                    );
                    if (fitted.seed === null)
                      throw new AutoMovieMotionHumanRefusal({
                        kind: "reach",
                        axis: "goal",
                        value: key.goals[limb].point,
                        reason: `the ${limb} took no swivel at its guard key`,
                        fix: "move the goal within the limb's reach, off its root",
                      });
                    return {
                      type: key.type,
                      time: key.time,
                      posture: key.posture,
                      pose: fitted.pose,
                    };
                  } catch (error: unknown) {
                    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
                    throw new AutoMovieMotionHumanRefusal({
                      kind: error.kind,
                      axis: `keys[${index}].${error.axis}`,
                      value: error.value,
                      feasible: error.feasible,
                      reason: error.reason,
                      fix: error.fix,
                    });
                  }
                },
            ),
            start,
            end,
          );
          return weight === undefined ? track : { ...track, weight };
        },
      ),
    });
  }

  /**
   * The fighting stance the performer stands in at the entry: its lead, its
   * line from the rear ankle to the lead's, and its length.
   *
   * Use it to orient footwork and strikes on the stance actually stood in,
   * so any stature and any stance width read their own. The lead is the foot
   * that stands farther along the entry's heading; a square stance (the feet
   * within 2 cm of level across the heading) leads with the left, and its
   * line is the heading's forward.
   *
   * Refusals: none. Skill and seed change nothing here.
   *
   * Source: the lead and the line of a fighting stance as the IBA coaching
   * manual, pp. 34 to 39, sets them.
   *
   * @param context The occurrence's context, whose entry stands the feet.
   * @returns The stance.
   */
  export function stance(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanGuard.IStance {
    const r: number = (context.entry.posture.yaw * Math.PI) / 180;
    const heading: IAutoMovieVector3 = { x: Math.sin(r), y: 0, z: Math.cos(r) };
    const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      context.entry.feet.right.ankle,
      context.entry.feet.left.ankle,
    );
    const ahead: number = AutoMovieEngineVector3.dot(apart, heading);
    const level: boolean = Math.abs(ahead) <= LEVEL;
    const lead: AutoMovieHumanSide = !level && ahead > 0 ? "right" : "left";
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      { x: apart.x, y: 0, z: apart.z },
      lead === "right" ? 1 : -1,
    );
    const length: number = AutoMovieEngineVector3.length(span);
    return {
      lead,
      rear: lead === "left" ? "right" : "left",
      line: level || length === 0
        ? heading
        : AutoMovieEngineVector3.scale(span, 1 / length),
      length,
    };
  }

  /** Convert a turn authored for the right side to the stance's active side.
   * Complete revolutions stay unwrapped so a pivot can display the full turn.
   */
  export function yaw(degrees: number, side: AutoMovieHumanSide, turns: number = 0): number {
    return (degrees + 360 * turns) * (side === "right" ? 1 : -1);
  }

  /**
   * Read where an opponent's chin stands at punching range, for a strike thrown
   * at nobody: before the performer along the stance's line, at shoulder height,
   * at nine tenths of the arm plus half the shoulders' width.
   *
   * Use it as the target of a shadow strike. For an opponent in the scene use
   * `AutoMovieMotionHumanFrame.of`. No refusal. Skill and seed change nothing
   * here.
   *
   * Source: the punching range of the IBA coaching manual, pp. 42 to 45; the
   * share is provisional.
   *
   * @param context The occurrence's context, whose entry stands the feet.
   * @returns The place, as a frame target.
   */
  export function opponent(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionFrameTarget {
    const measure: IAutoMovieBodyMeasure = context.body.measure;
    const range: number =
      0.9 * (measure.upperArm + measure.forearm) +
      0.5 * measure.shoulderHalfWidth;
    return {
      type: "world",
      transform: {
        position: AutoMovieEngineVector3.add(
          { ...context.entry.posture.root, y: measure.shoulderHeight },
          AutoMovieEngineVector3.scale(stance(context).line, range),
        ),
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    };
  }

  /**
   * Read how long a hand strike takes from its launch to its contact. After
   * another strike of its family it is the interval between the two contacts
   * less the time passed since the first, never under `least`. Otherwise it is
   * the lone strike's time scaled by this hand's way to the target over the rear
   * hand's, so a jab is faster than a cross.
   *
   * Use it to lay a strike's phases. No refusal.
   *
   * Skill and seed read the ranges given
   * (`AutoMovieMotionHumanVariation.quantity`).
   *
   * Source: Piorkowski et al. 2011 for the intervals' form; scaling by the way
   * is the repository's own.
   *
   * @param context The occurrence's context, whose entry names the strike
   *   before this one.
   * @param props The hand, the target, the ranges and the least time.
   * @returns Seconds.
   */
  export function delivery(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGuard.IDelivery,
  ): number {
    const from: IAutoMovieMotionHumanEntryState.IFrom | undefined =
      context.entry.from;
    if (from !== undefined && from.family === props.family) {
      const contact: number =
        from.motion.events.find(
          (event: IAutoMovieMotionEvent): boolean =>
            event.name === props.contact,
        )?.time ?? from.share * from.motion.end;
      return Math.max(
        props.least,
        AutoMovieMotionHumanVariation.quantity(context, {
          range: props.same ? props.intervals.same : props.intervals.alternating,
        }).value - Math.max(0, from.share * from.motion.end - contact),
      );
    }
    function way(side: AutoMovieHumanSide): number {
      return AutoMovieMotionHumanReach.prepareMeasure(context, {
        limb: `${side}Arm`,
        side,
        target: props.target,
        effector: { type: "hand", side, surface: "fist" },
      })(0).distance;
    }
    const rear: number = way(stance(context).rear);
    const lone: number = AutoMovieMotionHumanVariation.quantity(context, {
      range: props.lone,
    }).value;
    return rear > 0 ? (lone * way(props.side)) / rear : lone;
  }

  /**
   * Read how far the stance steps in for a hand to reach a target: along the
   * floor toward it by what the arm lacks, at most the stance's length, and
   * nothing where the hand reaches it already.
   *
   * Use it as the travel of `AutoMovieMotionHumanStep.shuffle`, which lands a
   * foot the entry left in the air even for no travel. No refusal. Skill and
   * seed change nothing here.
   *
   * Source: the stepping jab of the IBA coaching manual, pp. 36 to 39.
   *
   * @param context The occurrence's context, whose entry stands the feet.
   * @param props The hand, its surface and the target.
   * @returns The level travel, world metres.
   */
  export function advance(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGuard.IAdvance,
  ): IAutoMovieVector3 {
    const lack: number = -AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: `${props.side}Arm`,
      side: props.side,
      target: props.target,
      effector: props.effector,
    })(0).slack;
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
      AutoMovieEngineVector3.subtract(
        AutoMovieMotionHumanFrame.prepareAt(context, {
          target: props.target,
        })(0).position,
        context.entry.posture.root,
      ),
    );
    const apart: number = AutoMovieEngineVector3.length(toward);
    return lack > 0 && apart > 0
      ? AutoMovieEngineVector3.scale(
          toward,
          Math.min(lack, stance(context).length) / apart,
        )
      : { x: 0, y: 0, z: 0 };
  }
}

interface IGuardKey extends IHumanShownGoalKey {
  goals: Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal>;
}

/* Prepare at the keys that change the shape of the guard's base. */
function guardFitTimes(
  beneath: readonly IAutoMovieMotionHumanPreparedPart[],
  start: number,
  end: number,
): readonly number[] {
  const times: Set<number> = new Set([start]);
  for (const part of beneath)
    for (const track of part.tracks) {
      if (track.start >= end || track.end <= start) continue;
      if (track.type === "joint" && track.entered !== true) {
        const channel: ReturnType<typeof motionHumanChannel> =
          motionHumanChannel(track.bone);
        if (channel !== "head" && channel !== "trunk") continue;
        for (const time of track.angles.times)
          if (start < time && time < end) times.add(time);
      } else if (
        track.type !== "posture" ||
        (!track.channels.includes("head") && !track.channels.includes("trunk"))
      )
        continue;
      if (start < track.start && track.start < end) times.add(track.start);
      if (start < track.end && track.end < end) times.add(track.end);
      times.add(end);
    }
  return [...times].sort((a: number, b: number): number => a - b);
}

/*
 * What the stance's root, neck and head are read from at a second, in closed
 * form: the entry posture, the window it forms over, its middle and height,
 * its turn from the entry, the head's turn back to the line, and whether it
 * bounces once held.
 */
interface IStood {
  /* The entry posture. */
  entry: IAutoMovieMotionHumanPosture;

  /* The action second it starts forming. */
  start: number;

  /* The action second it stands formed. */
  end: number;

  /* The stance's middle on the floor, world metres. */
  centre: IAutoMovieVector3;

  /* The root's height in the stance, metres. */
  height: number;

  /* The root's turn from the entry's heading, degrees. */
  turn: number;

  /* The neck's and the head's turn back to the line, degrees. */
  facing: number;

  /* Whether the root bounces once the stance is formed. */
  bounce: boolean;
}

/*
 * A second of the stance and its posture there.
 */
interface IStoodKey {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
}

/*
 * The joints the stance turns, each with its angles in a posture.
 */
const TURNED: readonly {
  bone: "neck" | "head";
  angles: (
    posture: IAutoMovieMotionHumanPosture,
  ) => readonly [number, number, number] | undefined;
}[] = [
  { bone: "neck", angles: (posture) => posture.joints.neck },
  { bone: "head", angles: (posture) => posture.joints.head },
];

/*
 * The stance's posture at a second: the root carried from the entry to the
 * stance's middle, sunk and turned by the minimum-jerk share of the forming
 * window, less the bounce `HUMAN_STANCE_BOUNCE` of the sink, `(1 - cos) / 2`
 * at `HUMAN_STANCE_RATE`, once formed; the neck tucked to `HUMAN_STANCE_TUCK`
 * and the neck and the head turned back to the line by the same share.
 */
function prepareStoodAt(
  stood: IStood,
): (t: number) => IAutoMovieMotionHumanPosture {
  const entry: IAutoMovieMotionHumanPosture = stood.entry;
  const sink: number = Math.abs(Math.min(0, stood.height - entry.root.y));
  const neck: readonly [number, number, number] = entry.joints.neck ?? [0, 0, 0];
  const head: readonly [number, number, number] = entry.joints.head ?? [0, 0, 0];
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): IAutoMovieMotionHumanPosture => {
    const s: number = share(
      Math.min(1, Math.max(0, (t - stood.start) / (stood.end - stood.start))),
    );
    const bounce: number =
      stood.bounce && t > stood.end
        ? HUMAN_STANCE_BOUNCE *
          sink *
          0.5 *
          (1 - Math.cos(2 * Math.PI * HUMAN_STANCE_RATE * (t - stood.end)))
        : 0;
    return {
      ...entry,
      root: {
        x: entry.root.x + (stood.centre.x - entry.root.x) * s,
        y: entry.root.y + (stood.height - entry.root.y) * s - bounce,
        z: entry.root.z + (stood.centre.z - entry.root.z) * s,
      },
      yaw: entry.yaw + stood.turn * s,
      joints: {
        ...entry.joints,
        neck: [
          neck[0] + (HUMAN_STANCE_TUCK - neck[0]) * s,
          neck[1],
          neck[2] + stood.facing * s,
        ],
        head: [head[0], head[1], head[2] + stood.facing * s],
      },
    };
  };
}

/*
 * The seconds of each top and bottom of the bounce after the stance forms and
 * before it ends: a quarter of the bounce's period apart, where its rate is 0,
 * so stop keys there take the cosine's own rest.
 */
function bounces(start: number, end: number, bounce: boolean): number[] {
  const quarter: number = 1 / (4 * HUMAN_STANCE_RATE);
  const times: number[] = [];
  if (!bounce) return times;
  for (let t: number = start + quarter; t < end; t += quarter) times.push(t);
  return times;
}

/** One foot's placement and optional swing into the guard. */
interface IGuardFoot {
  side: AutoMovieHumanSide;
  leaves: IAutoMovieMotionHumanEntryState.IFoot;
  lands: IAutoMovieMotionHumanFoot.IPlacement;
  step?: IGuardSwing;
}

/** The foot's takeoff and touchdown in action seconds. */
interface IGuardSwing {
  start: number;
  end: number;
}

/** Prepare a sole-aware swing between the entry and the stance's plants. */
function prepareGuardFoot(
  context: IAutoMovieMotionHumanActionContext,
  { side, leaves, lands, step }: IGuardFoot,
  root: IAutoMovieMotionHumanPreparedRoot,
  clearance: number,
): IAutoMovieMotionHumanPreparedTrack {
  const swing: ReturnType<typeof prepareHumanFootSwing> | undefined =
    step === undefined
      ? undefined
      : prepareHumanFootSwing(context.body, side, leaves, lands, clearance);
  const range: ReturnType<typeof prepareSwingAnkle> = prepareSwingAnkle(
    context,
    side,
    root,
  );
  const stops: number[] = [root.start];
  if (step !== undefined && step.start > root.start) stops.push(step.start);
  if (step !== undefined) stops.push(step.end);
  if (root.end > stops.at(-1)!) stops.push(root.end);
  const keys: readonly IHumanLegKey[] = prepareHumanPathKeys(
    (time: number): IAutoMovieRigidTransform => {
      const foot: IAutoMovieMotionHumanFoot.IPlacement =
        step === undefined || time <= step.start
          ? leaves
          : time >= step.end
            ? lands
            : range(swing!((time - step.start) / (step.end - step.start)), time, step);
      return { position: foot.ankle, rotation: foot.rotation };
    },
    stops,
  ).map(
    ({ type, time, point, rotation }: IHumanPathKey): IHumanLegKey => ({
      type,
      time,
      ankle: point,
      rotation,
    }),
  );
  const position: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: keys.map(
      ({ type, time, ankle }: IHumanLegKey): AutoMovieEngineMotionKeyCurve.IVectorKey =>
        ({ type, time, value: ankle }),
    ),
  });
  const rotation: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "rotation",
    keys: keys.map(
      ({ type, time, rotation }: IHumanLegKey): AutoMovieEngineMotionKeyCurve.IRotationKey =>
        ({ type, time, value: rotation }),
    ),
  });
  const readRoot: ReturnType<typeof prepareReadPreparedVector> =
    prepareReadPreparedVector(root.position);
  const readHeading: ReturnType<typeof prepareReadPreparedRotation> =
    prepareReadPreparedRotation(root.rotation);
  const parent: IAutoMovieRigidTransform = preparePlacePreparedBone(
    context.body,
    context.body.chains[`${side}Leg`]!.parent!,
  )({
    ...context.entry.posture,
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
  });
  return prepareHumanLegTrack(
    context,
    { side, keys, start: root.start, end: root.end },
    {
      position,
      rotation,
      parent: (time: number): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.prepareCompose({
          position: readRoot(time),
          rotation: readHeading(time),
        })(parent),
    },
  );
}

/*
 * A horizontal direction's heading, degrees about +Y; the fallback when it
 * has no horizontal length.
 */
function heading(direction: IAutoMovieVector3, fallback: number): number {
  return Math.hypot(direction.x, direction.z) > 1e-9
    ? (Math.atan2(direction.x, direction.z) * 180) / Math.PI
    : fallback;
}

/*
 * How far apart along the heading two ankles may stand and still stand
 * level, metres: a square stance's placement noise, far below a fighting
 * stance's stagger of about half a metre.
 */
const LEVEL: number = 0.02;
