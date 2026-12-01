import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionEvent,
  IAutoMovieBodyMeasure,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanGuard } from "../compose/internal/motionHumanGuard";
import { motionHumanStance } from "../compose/internal/motionHumanStance";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";

/**
 * A fighter's guard: the fighting stance taken and read, and the gloves held
 * at the guard. Both fists stand at their ear's height, a short distance
 * ahead of the jaw, the rear one outside its ear and the lead one before its
 * own shoulder (the boxing, MMA and Muay Thai guards); a boxing guard carries
 * them nearer, between jaw and ear height.
 *
 * The glove places are read on the posture beneath at every second, so the
 * gloves ride the root, the trunk's turn and the head as they move (a step, a
 * slip, a punch's turn), and they scale with the body's own face and arms.
 */
export namespace AutoMovieMotionHumanGuard {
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
   * Result: the moving legs' primitives from `from` to `until`, each foot
   * lifted by `step.clearance` over its half of `[from, to]`; the root's and
   * the neck's writes as a `warp`-stage modifier; each moving foot's plants.
   * It reads `step.clearance`.
   *
   * Refusals: `parameter` when `to` does not come after `from`, or `until`
   * before `to` (axis `to` or `until`).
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
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function take<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGuard.ITake<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    const until: number = props.until === undefined ? props.phases.duration : props.phases.at(props.until);
    if (to <= from || until < to)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: to <= from ? "to" : "until",
        value: to <= from ? props.to : props.until,
        feasible: {
          kind: "range",
          minimum: to <= from ? from : to,
          maximum: null,
          unit: "s",
          ...(to <= from ? { open: "minimum" as const } : {}),
        },
        reason: `the stance forms from ${from} s to ${to} s and holds to ${until} s`,
        fix: "set the stance after it starts forming, and hold it no shorter than that",
      });
    const read: IAutoMovieMotionHumanGuard.IStance = stance(context);
    const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
    const line: number =
      props.facing !== undefined
        ? heading(
            AutoMovieEngineVector3.subtract(
              AutoMovieMotionHumanFrame.at(context, { target: props.facing, seconds: from }).position,
              entry.posture.root,
            ),
            entry.posture.yaw,
          )
        : heading(read.line, entry.posture.yaw);
    const clearance: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
      context,
      { key: "step.clearance" },
    );
    const taken: motionHumanStance.IResult = motionHumanStance.take(context, {
      lead: props.lead ?? read.lead,
      line,
      centre: AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(entry.feet.left.ankle, entry.feet.right.ankle),
        0.5,
      ),
      from,
      to,
      until,
      bounce: props.bounce ?? true,
      clearance: clearance.value,
    });
    return AutoMovieMotionHumanAuthoring.part({
      primitives: taken.primitives,
      modifiers: taken.modifiers,
      contacts: taken.contacts,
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
   * Result: each held arm's channel claimed over `[from, to]`, its goal the
   * glove's guard place on the posture beneath (forward kinematics of that
   * posture without its limb goals): the knuckles at the place, the elbow
   * bending down and forward of the shoulder, the fist continuing the forearm.
   * No event, no defaults.
   *
   * Refusals: `parameter` when the window does not close after it opens (axis
   * `to`), or when `sides` names no arm (axis `sides`).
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
   * @returns The part: one primitive per held arm.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as above.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function hold<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGuard.IHold<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    if (to <= from)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.to,
        feasible: { kind: "range", minimum: from, maximum: null, unit: "s", open: "minimum" },
        reason: `the guard ends at ${to} s, not after it starts at ${from} s`,
        fix: "end the guard at an instant after the one it starts at",
      });
    const sides: readonly AutoMovieHumanSide[] = props.sides ?? ["left", "right"];
    if (sides.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "sides",
        value: sides,
        reason: "the guard holds no arm",
        fix: "name at least one arm, or hold both by leaving sides out",
      });
    const guard: ReturnType<typeof motionHumanGuard.prepare> =
      motionHumanGuard.prepare(
        context.body,
        props.lead ?? stance(context).lead,
        props.style,
      );
    const primitives: IAutoMovieMotionHumanPrimitive[] = sides.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive => {
        const limb: "leftArm" | "rightArm" = `${side}Arm`;
        return {
          channels: [limb],
          reads: ["root", "trunk", "head"],
          from,
          to,
          write: (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture => {
            const goal: IAutoMovieHumanLimbGoal = guard(posture)[limb];
            return { ...posture, limbs: { ...posture.limbs, [limb]: goal } };
          },
        };
      },
    );
    return AutoMovieMotionHumanAuthoring.part({ primitives });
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
      line: level || length === 0 ? heading : AutoMovieEngineVector3.scale(span, 1 / length),
      length,
    };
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
        from.plan.events.find(
          (event: IAutoMovieMotionEvent): boolean =>
            event.name === props.contact,
        )?.share ?? from.share;
      return Math.max(
        props.least,
        AutoMovieMotionHumanVariation.quantity(context, {
          range: props.same ? props.intervals.same : props.intervals.alternating,
        }).value - Math.max(0, (from.share - contact) * from.plan.duration),
      );
    }
    function way(side: AutoMovieHumanSide): number {
      return AutoMovieMotionHumanReach.measure(context, {
        limb: `${side}Arm`,
        side,
        target: props.target,
        seconds: 0,
        effector: { type: "hand", side, surface: "fist" },
      }).distance;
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
    const lack: number = -AutoMovieMotionHumanReach.measure(context, {
      limb: `${props.side}Arm`,
      side: props.side,
      target: props.target,
      seconds: 0,
      effector: props.effector,
    }).slack;
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
      AutoMovieEngineVector3.subtract(
        AutoMovieMotionHumanFrame.at(context, {
          target: props.target,
          seconds: 0,
        }).position,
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
