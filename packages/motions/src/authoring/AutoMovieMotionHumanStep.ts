import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanProxemics,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
  IAutoMovieResolveBalanceOutcome,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionEvent,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { walkLongestStep } from "../compose/locomotion/walkLongestStep";
import { planHumanGait } from "../compose/locomotion/planHumanGait";
import { runGait } from "../compose/locomotion/run";
import type { IHumanPlan } from "../compose/prepared/IHumanPlan";
import { planHumanAction } from "../compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../compose/prepared/prepareHumanPlan";
import { type IPlannedWalk, planHumanWalk } from "../compose/locomotion/planHumanWalk";
import { prepareHumanWalk } from "../compose/locomotion/prepareHumanWalk";
import { prepareHumanShuffle } from "../compose/prepared/prepareHumanShuffle";
import { joinHumanParts } from "../compose/prepared/joinHumanParts";
import { prepareHumanBalanceReadingPlacement } from "../compose/internal/humanBalanceReadingPlacement";
import type { IHumanBalanceReadingPlaced } from "../compose/internal/IHumanBalanceReadingPlaced";
import { prepareHumanLegArc } from "../compose/internal/humanLegArc";
import type { IHumanLegKey } from "../compose/prepared/IHumanLegKey";
import { prepareHumanLegTrack } from "../compose/prepared/prepareHumanLegTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { prepareHumanRootTrack } from "../compose/prepared/prepareHumanRootTrack";
import { prepareHumanFootOffset } from "../posture/internal/prepareHumanFootOffset";
import { humanFrameHeading } from "../posture/internal/humanFrameHeading";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanBase } from "./AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { humanGap } from "./internal/humanGap";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";
import { walkApproachChest } from "../compose/locomotion/walkApproach";
import { planWalkApproach } from "../compose/locomotion/walkApproach";
import { climbStairsStepTiming } from "../compose/stairs/climbStairsStep";
import { planHumanClimb } from "../compose/stairs/climbStairsStep";
import { walkCuts } from "../compose/locomotion/walkCuts";
import type { IHumanWalkStep } from "../compose/locomotion/IHumanWalkStep";
import { WALK_YIELDS } from "../compose/locomotion/WALK_YIELDS";

/**
 * Moves the body's support in whole steps: travelling to a root frame, catching
 * a push with capture steps, and choosing a base pose that brings a set of
 * goals within reach.
 *
 * A normal step is `step.length` of stature (0.41, Murray, Drought and Kory
 * 1964; Grieve and Gear 1966), the first and last shortened to
 * `step.firstShare`; the weight moves to the landing foot before the trailing
 * foot lifts, and the swinging sole clears the ground by `step.clearance`.
 */
export namespace AutoMovieMotionHumanStep {
  /**
   * The distance two people keep, chest to target, by what they are doing.
   *
   * Use it to place a person by another: to stage an entry, to size a walk, or
   * to read whether two people stand where an act needs them. `approach` and
   * `toward` read the same gaps on the way.
   *
   * `request` is metres or a named gap: `intimate` 0.3, `faceToFace` 0.6,
   * `personal` 1.0, `fighting` 1.5 and `social` 1.6 (Hall 1966; Hayduk 1978;
   * Maloney, Renshaw and Farrow 2021), or `handing`, where both people's hands
   * meet midway with the elbows flexed 35 degrees (provisional). Skill and seed
   * change nothing.
   *
   * @param request The named gap or metres.
   * @param self The person's measure.
   * @param other The other person's measure; the person's own when absent.
   * @returns The gap, metres, horizontal, from the front of the chest.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `at` for metres that
   *   are not positive: give a positive distance. `reach` on `at` where the two
   *   hands cannot meet ahead of the chests: give the gap in metres.
   */
  export function gap(
    request: IAutoMovieMotionHumanProxemics.Band | number,
    self: IAutoMovieBodyMeasure,
    other: IAutoMovieBodyMeasure = self,
  ): number {
    return humanGap(request, self, other);
  }

  /**
   * Read the cuts a walk declares: the actions it may be cut into, and in
   * which windows and how. A law that walks as its own act (an approach)
   * declares these as its `interrupts`. No refusal.
   *
   * @returns The walk's cut table.
   * @todo Delete once a template's descriptor declares its cuts and yields.
   */
  export function cuts(): IAutoMovieMotionHumanActionLaw["interrupts"] {
    return walkCuts;
  }

  /**
   * Read the channels a walk lets an overlay take: the head, the hands and the
   * arms it would swing. A law that walks as its own act declares these as
   * its `yields`. No refusal.
   *
   * @returns The walk's yielded channels.
   * @todo Delete once a template's descriptor declares its cuts and yields.
   */
  export function yields(): IAutoMovieMotionHumanActionLaw["yields"] {
    return WALK_YIELDS;
  }

  /**
   * Read how far the front of the chest stands ahead of the ankles' midpoint
   * in this body's standing posture, metres: the gap a walk toward a person
   * or a wall leaves for the chest. No refusal.
   *
   * @param body The body.
   * @returns Metres, positive.
   */
  export function chest(body: IAutoMovieMotionHumanBody): number {
    return walkApproachChest(body);
  }

  /**
   * Steps over an obstacle: the lead foot swings over it and lands beyond, the
   * trail foot follows, each sole clearing the obstacle's collider at its
   * lowest toe and sole point.
   *
   * Use it for a stride over a low obstacle the feet must clear; to stand on
   * the obstacle, step onto it with `toward`. Lay the phases with
   * `measureOver`.
   *
   * Each swing rises to an apex above the obstacle and lands on its target,
   * as Cheetah-Software's foot swing (two Bezier halves to an apex) does.
   * Skill and seed change nothing: the stride follows the obstacle and the
   * body alone.
   *
   * Result: a part on the legs and the root; plants on each foot between its
   * contact and its next toe-off; events at the four instants.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, obstacle and lead foot.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `obstacle`) for an
   *   obstacle the performance lacks: add it; `reach` (axis `obstacle`) for an
   *   obstacle too high or too deep for a stride: step onto it instead.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function over<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IOver<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanStep.over",
      [context, props],
    );
  }

  /**
   * Measures how long each swing over an obstacle takes for this body,
   * seconds.
   *
   * Use it to lay the phases `over` reads. The crossing takes
   * `2.4 sqrt(l / 0.93)` seconds for a hip height `l` in metres, scaled with
   * the body by dynamic similarity (Alexander 1984); the lead swings over 34 %
   * of it and the trail over 32 % (provisional). Skill and seed change
   * nothing.
   *
   * @param context The occurrence's context.
   * @param props The obstacle.
   * @returns The lead and trail swings, seconds.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `obstacle`) for an
   *   obstacle the performance lacks: add it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureOver(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IMeasureOver,
  ): IAutoMovieMotionHumanStep.IOverMeasure {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanStep.measureOver",
      [context, props],
    );
  }

  /**
   * Steps one foot across behind the other, both feet then planted, as a
   * curtsy's cross-behind step.
   *
   * Use it for a cross step in place; pair it with `AutoMovieMotionHumanBase`
   * for a knee dip. For travel, use `toward`. The foot swings on a
   * minimum-jerk trajectory (Flash and Hogan 1985) clear of the other shank.
   * Skill and seed change nothing.
   *
   * Result: a part on the stepping leg; a plant on each foot outside the
   * step; an event at `time`.
   *
   * @param context The occurrence's context.
   * @param props The phases, instant, side and distance.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `base` (axis `base`) when not entered
   *   standing: stand first; `reach` (axis `by`) for a cross beyond the leg's
   *   reach, with the feasible range: cross less.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function cross<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.ICross<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanStep.cross",
      [context, props],
    );
  }

  /**
   * Walks with a partner, keeping the offset this body's root had to the
   * partner's displayed root at `start`: the feet step the same displacement
   * in whole steps.
   *
   * Use it for a body led or held by another, such as a hostage walked
   * backward by its holder; for travel to a place, use `toward`. The offset is
   * stored once in the partner's root frame and re-read from the partner's
   * root at every second, as MoveIt's attached body and Blender's Child Of
   * keep a child on its parent. The partner is read only as earlier stages
   * place it. Skill and seed change nothing.
   *
   * Result: a part on the legs and the root; plants per step.
   *
   * @param context The occurrence's context.
   * @param props The phases, partner and window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `partner`) for an
   *   absent partner: add it or place it earlier.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function follow<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IFollowPartner<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanStep.follow",
      [context, props],
    );
  }

  /**
   * Lunges: the leading foot leaves at `start` and lands `travel` metres ahead
   * at `time`, the pelvis carried and lowered until both legs reach their feet,
   * then both return by `back` when given.
   *
   * Use it for a fencing or firearm advance and a lunge stretch; for travel in
   * several steps, use `toward`. The swing and the pelvis follow minimum-jerk
   * trajectories (Flash and Hogan 1985). Skill and seed change nothing.
   *
   * Result: a part on the legs and the root; plants on each foot outside its
   * swing; events at `start` and `time`.
   *
   * @param context The occurrence's context.
   * @param props The phases, side, travel and instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` (axis `travel`) for a lunge
   *   beyond the legs' reach, with the feasible range: lunge less.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function lunge<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.ILunge<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanStep.lunge",
      [context, props],
    );
  }

  /**
   * Prepares a complete walk or run in the given gait.
   *
   * Use this to declare a gait with its own speed, footfalls and relaxed arm
   * carriage, or use a named running pace for its forefoot stance and flight.
   * Use {@link toward} for a few steps within an otherwise fixed act,
   * or `AutoMovieMotionHumanBase.travel` to place travel on an act's phased
   * clock. Its part lasts as long as the walk it plans.
   *
   * The destination and waypoints are in world metres. With `on`, they are read
   * where that support stands at the action's start and the feet travel with
   * the support. Without it, the walk keeps the level of the ground its entry
   * stands on, a raised floor the performance does not model included. Specify
   * the gait speed as a dimensionless Froude number and the step length and
   * swing lift in hip heights. Specify `armSwing` in [0, 2], `stride` in [0.6,
   * 1.3] and `elbows` in degrees in [0, 30]; the defaults are 1, 1 and 0
   * respectively. The plan's toe-offs, heel strikes and contact windows keep
   * one clock with the displayed posture. Skill and seed vary the free step
   * timing. Set `gait.called` to keep the planned step period unless a cadence
   * track supplies its own phase correction. In a neutral straight gait, that
   * period is the longest step in metres divided by the speed in m/s. For a
   * chosen period, set the gait's `step` to return speed times period divided
   * by the body's hip height. The same plan can be sampled in any order.
   *
   * Speed follows dynamic similarity (Alexander 1984). The stance rockers are
   * those of Perry and Burnfield's _Gait Analysis_, 2nd ed.
   *
   * @example
   *   const part = AutoMovieMotionHumanStep.gait(context, {
   *     gait: { ...gait, swing: 0.7 },
   *   });
   *
   * @param context The occurrence, its entry and the route parameters.
   * @param props The custom gait or named running pace and optional support.
   * @returns The part with its end, foot events and contact windows. Use the
   *   end to lay out phases without planning the gait again.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a scale outside its
   *   stated range or on an infeasible cadence. Use valid scales or a beat
   *   track the gait can follow. `reach` on `path` when a route is blocked.
   *   Pass through a larger opening or go around the obstacle. `base` on `on`
   *   when a support moves faster than the approach. Slow the support or use a
   *   faster gait.
   */
  export function gait(
    context: IAutoMovieMotionHumanActionContext<
      Omit<IAutoMovieMotionHumanWalkParams, "pace">
    >,
    props: IAutoMovieMotionHumanStep.IGait,
  ): IAutoMovieMotionHumanStep.IGaitPart {
    const plan: IHumanPlan = planHumanAction(
      planHumanGait(context, {
        ...props,
        gait: typeof props.gait === "string" ? runGait(props.gait) : props.gait,
      }),
      context,
    );
    return { ...prepareHumanPlan(plan), end: plan.end };
  }

  /**
   * Prepares a walk that stops a chest-relative gap from a target.
   *
   * Use it to approach a person, a prop or a point. Use {@link gait} when a
   * floor destination is already known or {@link toward} for steps on an
   * existing act's clock. The gap is horizontal world metres or a named
   * interpersonal band, `personal` when absent. A person can be approached from
   * a named side in their own frame. `avoid` names people to pass around in the
   * order given. The default pace is `normal`. Manner and effort vary pace,
   * stride and carriage, and the performer's skill and seed vary free step
   * timing without changing the stop gap.
   *
   * The target is read as perceived when the action starts. `track: true`
   * follows a person composed earlier to where they stop, keeping turns in
   * their path and waiting when needed to arrive 0.42 s after their measured
   * stop. `track: "pace"` matches their speed along the same route before
   * closing the distance as the walker can. Tracking follows Rio, Rhea and
   * Warren (2014). Passing clearance follows Gerin-Lajoie, Richards and
   * McFadyen (2005).
   *
   * @param context The action's occurrence and entering stance.
   * @param props The target, stop, route and walk options.
   * @returns The part and its end in seconds, with its toe-offs, heel strikes,
   *   `lastFootfall`, `arrive`, contact windows and a `depart` event if the
   *   walk waits.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `at` for a target
   *   closer than the gap, or on `from` or `track` for a non-person target. Ask
   *   for a shorter gap, or omit the side or tracking. A blocked stop or walk
   *   refuses with `reach` on `path`; choose a clear route or side. Compose a
   *   tracked person before the performer that follows them.
   */
  export function approach(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanApproach.IParams,
  ): IAutoMovieMotionHumanStep.IGaitPart {
    const plan: IHumanPlan = planHumanAction(
      planWalkApproach({ ...context, params: props }),
      context,
    );
    return { ...prepareHumanPlan(plan), end: plan.end };
  }

  /**
   * Walks to a root frame in whole steps between two instants of the act and
   * stands on its arrival, facing the frame's heading.
   *
   * Use it for a few steps inside an act whose base is otherwise in place: to a
   * counter before a reach, back from a door, to the stance {@link stance}
   * chose. For the act's whole base crossing the floor, use
   * `AutoMovieMotionHumanBase.travel`; for fighting footwork, {@link shuffle};
   * for one push's catch, {@link capture}.
   *
   * The target is read once, at `start`; its position is where the root arrives
   * on the floor and its heading (+Z) the facing. The steps are the walk
   * planner's from the act's entry: a normal step of `step.length` of stature,
   * the first and last shortened, each foot rolling over its heel, flat foot
   * and forefoot with its contact fixed on the floor and swinging clear between
   * footprints, the weight on the landing foot before the trailing foot lifts.
   * Result: the walk's root, leg and arm tracks keyed at its footfalls from
   * `start`, holding the arrival stance after the last step, with each foot's
   * plants and the walk's numbered toe-offs and heel strikes, shifted into the
   * window. Skill and seed vary the step timing as the walk does.
   *
   * Source: step length as a share of stature (Grieve and Gear 1966; Murray,
   * Drought and Kory 1964); the stance rockers (Perry and Burnfield, Gait
   * Analysis, 2nd ed.); speed by Froude number (Alexander 1984).
   *
   * @param context The occurrence's context.
   * @param props The phases, the target and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `target` when the entry has
   *   no planted foot (fix: enter standing); `parameter` on `end` when the steps
   *   outlast the window, with the earliest feasible second (fix: lengthen the
   *   window or step nearer).
   */
  export function toward<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IToward<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const feet: IAutoMovieMotionHumanActionContext["entry"]["feet"] =
      context.entry.feet;
    if (!feet.left.planted && !feet.right.planted)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "target",
        value: "airborne",
        reason: "the entry has no planted foot to step from",
        fix: "enter the act standing (a stand, a landing) or travel from a base",
      });
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    const target: IAutoMovieRigidTransform = prepareHumanFrame(
      context,
      props.target,
    )().at(start);
    const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
      mode: "walk",
      path: [target.position],
      face: humanFrameHeading(target.rotation),
    };
    const { plan }: IPlannedWalk = AutoMovieMotionHumanRefusal.unwrap(
      planHumanWalk(context, route),
    );
    if (start + plan.end > end + 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "end",
        value: props.end,
        feasible: {
          kind: "range",
          minimum: start + plan.end,
          maximum: null,
          unit: "seconds",
        },
        reason: `the steps take ${plan.end.toFixed(3)} s, but ${props.start} to ${props.end} lasts ${(end - start).toFixed(3)} s`,
        fix: "lengthen the window to the steps' seconds or step to a nearer target",
      });
    return prepareHumanWalk(
      context,
      plan,
      route,
      start,
      props.phases.end,
    );
  }

  /**
   * Catches a push with capture steps: when the impulse carries the
   * extrapolated centre of mass outside the support, the feet step to where it
   * can be caught; when the base absorbs it, nothing moves.
   *
   * Use it for a shove, a bump in a crowd or a lurch the body recovers from on
   * its feet. For a push the body cannot recover from, a fall law; to keep the
   * centre over the feet without stepping, `AutoMovieMotionHumanBalance`.
   *
   * The impulse (newton-seconds, world) acts at `time` on the entry stance, which
   * must stand on both feet. The engine's balance outcome reads it on the
   * body's own mass, centre and support: the extrapolated centre `x + v /
   * omega` against the support and the capture point, the margin
   * `balance.margin` and a reach of `step.length` capped by the walk's longest
   * step. Each capture step swings one foot from `time` on, one per
   * `step.period`, the foot nearer the first landing first and then
   * alternating, on a minimum-jerk parabola clearing `step.clearance`; the root
   * follows the mean of the ankles and keeps its height.
   *
   * Result: a root track keyed at the push and at each landing, and one leg
   * track per stepping foot keyed at its lift, its swing's apex and its
   * landing; the events `capture<k>` at each landing; each foot's plants; the
   * defaults read. Skill and seed change nothing here: the outcome is the
   * push's.
   *
   * Source: the extrapolated centre of mass and the margin of stability (Hof,
   * Gazendam and Sinke 2005); the capture point (Pratt et al. 2006).
   *
   * @param context The occurrence's context.
   * @param props The phases, the impulse and its instant.
   * @returns The part: no primitive when the base absorbs the push.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `impulse` when the entry
   *   does not stand on both feet, or when the push is beyond capture
   *   (feasible: the impulse the steps catch; fix: a fall, or a smaller push);
   *   `parameter` on `time` when the steps outlast the act.
   */
  export function capture<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.ICapture<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const step: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "step.length" });
    const clearance: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "step.clearance" });
    const period: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "step.period" });
    const margin: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "balance.margin" });
    const defaults: IAutoMovieMotionHumanDefault.IUse[] = [
      step.use,
      clearance.use,
      period.use,
      margin.use,
    ];
    const feet: IAutoMovieMotionHumanActionContext["entry"]["feet"] =
      context.entry.feet;
    if (!feet.left.planted || !feet.right.planted)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "impulse",
        value: "unplanted",
        reason: "capture steps start from a stance on both feet",
        fix: "enter the act standing on both feet",
      });
    const total: number = props.phases.end;
    const start: number = props.phases.time(props.time);
    const body: IAutoMovieMotionHumanBody = context.body;
    const placed: IHumanBalanceReadingPlaced =
      prepareHumanBalanceReadingPlacement(body)(context.entry.posture);
    const floor: number =
      placed.base.reduce(
        (sum: number, point: IAutoMovieVector3): number => sum + point.y,
        0,
      ) / placed.base.length;
    const hip: number =
      (body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!.y +
        body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!.y) /
      2;
    const outcome: IAutoMovieResolveBalanceOutcome.IOutcome =
      AutoMovieEngineKinematics.prepareResolveAutoMovieBalanceOutcome({
        mass: body.massModel.mass,
        length: placed.centre.y - floor,
        reach: Math.min(step.value, walkLongestStep() * hip),
        margin: margin.value,
        step: period.value,
      })({
        centre: placed.centre,
        velocity: { x: 0, y: 0, z: 0 },
        impulse: props.impulse,
        support: placed.base,
      });
    if (outcome.outcome === "fall")
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "impulse",
        value: Math.hypot(props.impulse.x, props.impulse.z),
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: outcome.bounds.step,
          unit: "newton-seconds",
        },
        reason: `the push carries the extrapolated centre beyond what capture steps reach`,
        fix: "use a fall, or a smaller impulse",
      });
    if (outcome.outcome === "absorb" || outcome.steps.length === 0)
      return prepareHumanPart({ defaults });
    if (start + outcome.steps.length * period.value > total + 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "time",
        value: props.time,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: total - outcome.steps.length * period.value,
          unit: "seconds",
        },
        reason: `${outcome.steps.length} capture steps take ${(outcome.steps.length * period.value).toFixed(3)} s after the push, past the act's end`,
        fix: "push earlier or lengthen the act",
      });
    // Each step swings the foot nearer its landing first, then the other,
    // alternating, one per period from the push; a swing's foot keeps its
    // rotation and lands with its sole on the floor at the landing.
    // With each swing go the places both feet stand at once it has landed.
    const entered: ICaptureStood = {
      time: start,
      left: { ankle: feet.left.ankle, rotation: feet.left.rotation },
      right: { ankle: feet.right.ankle, rotation: feet.right.rotation },
    };
    const soles: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: prepareHumanFootOffset(body, "left", "sole")(),
      right: prepareHumanFootOffset(body, "right", "sole")(),
    };
    const steps: readonly ICaptureStep[] = outcome.steps.reduce(
      (
        earlier: readonly ICaptureStep[],
        landing: IAutoMovieVector3,
        index: number,
      ): readonly ICaptureStep[] => {
        const before: ICaptureStep | undefined = earlier.at(-1);
        const stood: ICaptureStood = before?.stood ?? entered;
        const left: boolean =
          before === undefined
            ? AutoMovieEngineVector3.horizontalDistance(
                feet.left.ankle,
                landing,
              ) <=
              AutoMovieEngineVector3.horizontalDistance(
                feet.right.ankle,
                landing,
              )
            : before.swing.side === "right";
        const side: AutoMovieHumanSide = left ? "left" : "right";
        const departure: IAutoMovieMotionHumanFoot.IPlacement = left
          ? stood.left
          : stood.right;
        const arrival: IAutoMovieMotionHumanFoot.IPlacement = {
          ankle: AutoMovieEngineVector3.subtract(
            { x: landing.x, y: floor, z: landing.z },
            AutoMovieEngineQuaternion.rotateVector(
              departure.rotation,
              soles[side],
            ),
          ),
          rotation: departure.rotation,
        };
        const time: number = start + (index + 1) * period.value;
        return [
          ...earlier,
          {
            swing: {
              side,
              start: start + index * period.value,
              end: time,
              departure,
              arrival,
            },
            stood: left
              ? { time, left: arrival, right: stood.right }
              : { time, left: stood.left, right: arrival },
          },
        ];
      },
      [],
    );
    const swings: readonly ICaptureSwing[] = steps.map(
      (step: ICaptureStep): ICaptureSwing => step.swing,
    );
    const moves: readonly ICaptureFoot[] = [
      {
        side: "left",
        part: "leftFoot",
        swings: swings.filter(
          (swing: ICaptureSwing): boolean => swing.side === "left",
        ),
      },
      {
        side: "right",
        part: "rightFoot",
        swings: swings.filter(
          (swing: ICaptureSwing): boolean => swing.side === "right",
        ),
      },
    ];
    // The root follows the ankles' mean, which moves on each swing's
    // minimum-jerk progress and rests at every boundary, so stops at the
    // boundaries hold it exactly.
    const boundaries: readonly ICaptureStood[] = [
      entered,
      ...steps.map((step: ICaptureStep): ICaptureStood => step.stood),
    ];
    const origin: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      feet.left.ankle,
      feet.right.ankle,
    )(0.5);
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const heading: IAutoMovieQuaternion = humanPostureHeading(
      context.entry.posture,
    );
    return prepareHumanPart({
      tracks: [
        prepareHumanRootTrack({
          start,
          end: total,
          position: boundaries.map(
            (stood: ICaptureStood): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const moved: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
                AutoMovieEngineVector3.prepareLerp(
                  stood.left.ankle,
                  stood.right.ankle,
                )(0.5),
                origin,
              );
              return {
                type: "stop",
                time: stood.time,
                value: { x: root.x + moved.x, y: root.y, z: root.z + moved.z },
              };
            },
          ),
          rotation: [{ type: "stop", time: start, value: heading }],
        }),
        ...moves
          .filter(({ swings }: ICaptureFoot): boolean => swings.length !== 0)
          .map(({ side, swings: own }: ICaptureFoot): IAutoMovieMotionHumanPreparedLimb => {
            const keys: IHumanLegKey[] = own.flatMap(
              (swing: ICaptureSwing): IHumanLegKey[] => {
                const apex: IAutoMovieMotionHumanFoot.IPlacement =
                  prepareHumanLegArc(
                    swing.departure,
                    swing.arrival,
                    clearance.value,
                  )(0.5);
                return [
                  {
                    type: "stop",
                    time: swing.start,
                    ankle: swing.departure.ankle,
                    rotation: swing.departure.rotation,
                  },
                  {
                    type: "pass",
                    time: (swing.start + swing.end) / 2,
                    ankle: apex.ankle,
                    rotation: apex.rotation,
                  },
                  {
                    type: "stop",
                    time: swing.end,
                    ankle: swing.arrival.ankle,
                    rotation: swing.arrival.rotation,
                  },
                ];
              },
            );
            const last: ICaptureSwing = own[own.length - 1]!;
            return prepareHumanLegTrack(context, {
              side,
              start: own[0]!.start,
              end: total,
              settled: own[0]!.end,
              keys: [
                ...keys,
                ...(last.end < total
                  ? [
                      {
                        type: "stop" as const,
                        time: total,
                        ankle: last.arrival.ankle,
                        rotation: last.arrival.rotation,
                      },
                    ]
                  : []),
              ],
            });
          }),
      ],
      contacts: moves.flatMap(
        ({
          part,
          swings: own,
        }: ICaptureFoot): IAutoMovieMotionHumanPreparedContact[] =>
          // A foot stands from the act's start or its last landing until it
          // next lifts, or the act ends.
          [...own, undefined]
            .map(
              (
                next: ICaptureSwing | undefined,
                i: number,
              ): IAutoMovieMotionHumanPreparedContact => ({
                part,
                kind: "plant",
                support: { kind: "ground" },
                start: (i === 0 ? 0 : own[i - 1]!.end) / total,
                end: (next?.start ?? total) / total,
              }),
            )
            .filter(
              (window: IAutoMovieMotionHumanPreparedContact): boolean =>
                window.end > window.start,
            ),
      ),
      events: swings.map(
        (swing: ICaptureSwing, index: number): IAutoMovieMotionEvent => ({
          name: `capture${index + 1}`,
          ratio: swing.end / total,
        }),
      ),
      defaults,
    });
  }

  /**
   * Chooses the base pose for a set of goals: the first candidate, in the order
   * given, whose stance brings every goal within reach.
   *
   * Use it before a reach whose goals may lie beyond the standing body (a
   * shelf, a far handle, a pair of goals apart). Then walk to the chosen root
   * with {@link toward} when the candidate is `step`. For one goal's reach with
   * a lean, `AutoMovieMotionHumanReach.measure` alone.
   *
   * Each goal is measured from the entry at the act's start
   * (`AutoMovieMotionHumanReach.measure`): a hand, held prop or arm effector on
   * its arm, a foot or knee on its leg. `stay` holds when no goal needs a step
   * (a lean may close it); its root is the entry's. `step` is one adjustment
   * step of at most `step.length`: the root moves along the goals' needed
   * steps, weighted by each, far enough that every goal's needed step is
   * covered along its own direction; its heading is the entry's. Skill and seed
   * change nothing here.
   *
   * Source: base pose selection for reaching (Vahrenkamp, Asfour and Dillmann
   * 2013); step length as a share of stature (Grieve and Gear 1966).
   *
   * @param context The occurrence's context, whose entry is measured.
   * @param props The goals and the candidates in order.
   * @returns The chosen candidate and its root frame, world.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `goals` when no candidate
   *   brings every goal within reach (fix: add a candidate, move the goals
   *   nearer, or plan a travel first).
   */
  export function stance(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IStanceProps,
  ): IAutoMovieMotionHumanStep.IStance {
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        entry.yaw,
      );
    const needs: INeed[] = props.goals.map(
      (goal: IAutoMovieMotionHumanEffectorGoal): INeed => {
        const limb: IAutoMovieMotionHumanReach.Limb = limbOf(
          goal.effector,
          context.entry.holds,
        );
        const { measured, frame }: IAutoMovieMotionHumanReach.IMeasuredFrame =
          AutoMovieMotionHumanReach.prepareMeasureFrame(context, {
            limb,
            side:
              limb === "leftArm" || limb === "leftLeg" ? "left" : "right",
            target: goal.target,
            effector: goal.effector,
            ...(goal.margin === undefined ? {} : { margin: goal.margin }),
          })(0);
        const point: IAutoMovieVector3 = frame.position;
        const dx: number = point.x - entry.root.x;
        const dz: number = point.z - entry.root.z;
        const length: number = Math.hypot(dx, dz);
        return {
          step: measured.step,
          direction:
            length === 0
              ? { x: 0, y: 0, z: 0 }
              : { x: dx / length, y: 0, z: dz / length },
        };
      },
    );
    const longest: number = AutoMovieMotionHumanDefaults.number(context, {
      key: "step.length",
    }).value;
    const needsStep: boolean = needs.some((need: INeed): boolean => need.step > 0);
    for (const candidate of props.candidates) {
      if (!needsStep)
        return { candidate, root: { position: entry.root, rotation } };
      if (candidate === "stay") continue;
      const sum: IAutoMovieVector3 = needs.reduce(
        (total: IAutoMovieVector3, need: INeed): IAutoMovieVector3 =>
          AutoMovieEngineVector3.addScaled(total, need.direction, need.step),
        { x: 0, y: 0, z: 0 },
      );
      const norm: number = Math.hypot(sum.x, sum.z);
      if (norm === 0) continue;
      const along: IAutoMovieVector3 = {
        x: sum.x / norm,
        y: 0,
        z: sum.z / norm,
      };
      let distance: number = 0;
      let covered: boolean = true;
      for (const need of needs) {
        if (need.step === 0) continue;
        const cosine: number = AutoMovieEngineVector3.dot(
          along,
          need.direction,
        );
        if (cosine <= 0) {
          covered = false;
          break;
        }
        distance = Math.max(distance, need.step / cosine);
      }
      if (covered && distance <= longest)
        return {
          candidate,
          root: {
            position: AutoMovieEngineVector3.addScaled(
              entry.root,
              along,
              distance,
            ),
            rotation,
          },
        };
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "goals",
      value: props.goals.length,
      reason: `no candidate of ${props.candidates.join(", ")} brings every goal within reach`,
      fix: "add a candidate, move the goals nearer, or plan a travel first",
    });
  }

  /**
   * One fighting-stance step that keeps the stance: the foot nearer the
   * direction of travel moves first, and the other follows without crossing
   * (IBA coaching manual pp. 36 to 39: forward, the lead foot then the rear;
   * back, the rear then the lead; sideways, the near foot then the far).
   *
   * Use it for boxing and kickboxing footwork and for a strike's step-in: a
   * half-stance step-in is a `travel` of `step.stanceShare` of the stance's
   * length, and the stepping jab's rear foot is a `drag` follow from
   * mid-delivery to mid-return. For travel to a place in walking steps use
   * {@link toward}.
   *
   * Result: every step moves the stance rigidly: each foot's place turned about
   * the pivot's ball (or the middle of the ankles) by `turn` and moved by
   * `travel`; on a last step that changes `lead`, each foot lands on the
   * mirror, across the facing through the stance's middle, of the other foot's
   * place. A moving foot goes from place to place on minimum-jerk progress over
   * its window, repeated `count` times back to back, and holds its last place
   * to the end of the act. A stepping foot is lifted on a parabola peaking at
   * `step.clearance`; a dragged foot slides on the floor; a pivot foot turns
   * about its ball. The root is carried by the mean of the two ankles'
   * displacement from where it entered and turned with the stance, so the
   * pelvis stays over the base. Each foot's plants are contact windows between its swings; a foot
   * that stays or pivots bears throughout, and a dragged foot bears no plant
   * while it slides. The events `step<k>` close each step.
   *
   * An entry foot an interrupted step left in the air moves first and lands at
   * the height the other foot bears at.
   *
   * Refusals: `parameter` on a step that neither travels, turns, changes lead
   * nor lands an airborne foot (axis `travel`); a free foot without a pivot
   * (axis `free`); a pivot with travel or a lead change (axis `pivot`); a first
   * foot that is the pivot (axis `first`); a first foot that does not land
   * after it lifts (axis `to`); a follow that does not end after it starts
   * (axis `follow.to`); a trailing step that lifts before the first foot lands
   * or a drag that starts before the first foot lifts (axis `follow.from`); a
   * count that is not a whole number of at least 1, or steps that outlast the
   * phases (axis `count`).
   *
   * Variation: none of its own; the phases time the windows.
   *
   * Source: IBA coaching manual pp. 36 to 39; minimum-jerk motion (Flash and
   * Hogan 1985); toe clearance (`step.clearance`).
   *
   * @param context The occurrence's context, whose entry stands the feet.
   * @param props The phases, the travel, the first foot, its window and the
   *   follow.
   * @returns The part: the moving legs' tracks, the root's, the plants and the
   *   default it read.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as above.
   */
  export function shuffle<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IShuffle<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const clearance: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "step.clearance" });
    return {
      ...prepareHumanShuffle(context, props, clearance.value),
      defaults: [clearance.use],
    };
  }

  /**
   * How long a flight of stairs takes to climb at the body's stair cadence: the
   * steps the pattern takes and their seconds, and the settle on the last
   * tread.
   *
   * Use it to lay out the phases of an act that climbs with {@link climb}: the
   * climb's phase lasts `duration` and the settle after it `settle`.
   *
   * Result: step over step takes one step per tread and a last step that brings
   * the trailing foot to the last tread; step by step takes two steps per
   * tread. Each step lasts `60 / 90` seconds at the reference hip height, 90
   * steps a minute (Mian, Narici, Minetti and Baltzopoulos 2007, Gait Posture
   * 26:463), scaled by the square root of the hip height (dynamic similarity,
   * Alexander 1984). The settle is `stairs.settle` steps. Skill and seed change
   * nothing here; the phases' manner varies the timing.
   *
   * @param context The occurrence's context, whose body is measured.
   * @param props The tread count and the pattern.
   * @returns The steps, their seconds and the settle's seconds.
   */
  export function climbing(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IClimbing,
  ): IAutoMovieMotionHumanStep.IClimbed {
    const timed: { steps: number; period: number } = climbStairsStepTiming(
      context.body,
      props,
    );
    const settle: number = AutoMovieMotionHumanDefaults.number(context, {
      key: "stairs.settle",
    }).value;
    return {
      steps: timed.steps,
      duration: timed.steps * timed.period,
      settle: settle * timed.period,
    };
  }

  /**
   * Climbs a flight of stairs up or down from the act's start, ending with both
   * feet on the last tread.
   *
   * Use it for a staircase, a step up onto a platform or the treads of a moving
   * escalator. Time its phases with {@link climbing}. For a ladder,
   * `AutoMovieMotionHumanBase.hang`; for level ground, {@link toward}.
   *
   * Inputs: the flight lies ahead along the entry heading, its first nosing
   * `start` metres ahead of the toes (`stairs.start` when absent), `count`
   * treads of `riser` and `tread` metres (0.17 and 0.28 when absent, inside the
   * 2010 ADA ranges of 504.2), rising for `up` and falling below the floor for
   * `down`. `pattern` steps one foot per tread (`stepOverStep`, the default) or
   * both feet on each (`stepByStep`), the `lead` foot first. `on` names the
   * prop the treads belong to; `rail` the hand and the bar it takes. Each step
   * takes its share of the time from the start to `end`. The feet hold on the
   * last tread after it.
   *
   * Result: each foot lands with the middle of its sole on the middle of its
   * tread at its standing lateral place; a sole too long for the tread with
   * `stairs.edge` to spare hangs its heel over the nosing going up and its toes
   * going down. A swinging foot takes the shortest path that keeps every sole
   * point above the surface under it and `stairs.clearance` above each edge it
   * passes: going up it lifts beside the riser and follows the nosings, going
   * down it moves forward and lowers once its heel is past the nosing. Each
   * swing takes `stairs.swingShare` of its step. The pelvis moves between
   * stances on minimum-jerk progress over the middle of the feet, as high as
   * both legs reach, and lowers wherever either leg could not reach its foot.
   * The trunk inclines by `stairs.lean` going up and by a walk's inclination
   * going down (McFadyen and Winter 1988, J Biomech 21:733), shared by the
   * lumbopelvic rhythm. The heel rises about the ball as the toes extend. The
   * hanging arms swing clear of the thighs; a rail hand closes on the bar,
   * slides along it while bearing and lets go before the last stance. A flight
   * on a moving prop is carried by it. The part claims the root, the trunk, the
   * legs, the arms and a rail hand over the whole act. Its contacts are each
   * foot's plants (on the floor, the fixed floor frame or the prop `on` names)
   * and the rail grip; its events `toeOff<n>` and `treadContact<n>` per step
   * from 1, and `railContact` and `railRelease` with a rail. Skill and seed
   * vary each step's share of the time to `end` (6 % scatter for a novice, 3 %
   * for an elite, provisional), reported in the part's `variations`; the
   * arrival stays at `end`.
   *
   * Source: tread footprints and clearance (2010 ADA Standards 504.2); the
   * stair cadence (Mian et al. 2007); the trunk's inclination on stairs
   * (McFadyen and Winter 1988).
   *
   * @param context The occurrence's context, whose entry stands before the
   *   flight.
   * @param props The phases, the flight, the pattern, the lead, the prop, the
   *   rail and the arrival instant.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `count` when the
   *   rounded count is below one, on `riser` above 0.35 of the hip height and
   *   on `tread` below 0.6 of the foot (fix: a flight the body can climb);
   *   `affordance` on `rail.point` when the bar is absent, moves or does not
   *   run along the flight, and `reach` on `rail.point` when the grip misses it
   *   (fix: stage the performer beside a fixed rail).
   */
  export function climb<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IClimb<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    function read(key: IAutoMovieMotionHumanDefault.Key): IAutoMovieMotionHumanDefault.INumbered {
      return AutoMovieMotionHumanDefaults.number(context, { key });
    }
    const clearance: IAutoMovieMotionHumanDefault.INumbered =
      read("stairs.clearance");
    const edge: IAutoMovieMotionHumanDefault.INumbered = read("stairs.edge");
    const swing: IAutoMovieMotionHumanDefault.INumbered =
      read("stairs.swingShare");
    const lean: IAutoMovieMotionHumanDefault.INumbered = read("stairs.lean");
    const settle: IAutoMovieMotionHumanDefault.INumbered =
      read("stairs.settle");
    const start: IAutoMovieMotionHumanDefault.INumbered = read("stairs.start");
    // Each step's own time, drawn step by step around the cadence's.
    const durations: IAutoMovieMotionHumanVariation.IQuantified[] = Array.from(
      { length: climbStairsStepTiming(context.body, props).steps },
      (_: unknown, j: number): IAutoMovieMotionHumanVariation.IQuantified =>
        AutoMovieMotionHumanVariation.quantity(context, {
          range: STAIR_STEP,
          repeat: j,
        }),
    );
    const plan: IHumanPlan = planHumanClimb(context, props, {
      clearance: clearance.value,
      edge: edge.value,
      swing: swing.value,
      lean: lean.value,
      start: start.value,
      durations: durations.map(
        (d: IAutoMovieMotionHumanVariation.IQuantified): number => d.value,
      ),
    });
    return prepareHumanPlan(
      {
        ...plan,
        variations: durations.map(
          (
            d: IAutoMovieMotionHumanVariation.IQuantified,
          ): IAutoMovieMotionHumanVariation.IUse => d.use,
        ),
        defaults: [
          clearance.use,
          edge.use,
          swing.use,
          ...(props.direction === "down" ? [] : [lean.use]),
          settle.use,
          ...(props.start === undefined ? [start.use] : []),
        ],
      },
      {
        name: "climb",
        channels: [
          "root",
          "trunk",
          "leftLeg",
          "rightLeg",
          "leftArm",
          "rightArm",
          ...(props.rail === undefined
            ? []
            : [
                props.rail.hand === "left"
                  ? ("leftHand" as const)
                  : ("rightHand" as const),
              ]),
        ],
        start: 0,
        end: plan.end,
      },
    );
  }

  /**
   * Travel in a locomotion mode, with its starts, stops, turns, pivots and
   * reversals.
   *
   * When the walk determines the action's length, use {@link prepareLocomote}
   * before laying out the phases. Use it for turning in place,
   * strafing, backpedalling, a crouched or prone advance, hopping and skipping.
   * For a walk or run to a frame use `AutoMovieMotionHumanBase.travel`; for
   * footfalls on chosen marks use `AutoMovieMotionHumanBase.footwork`.
   *
   * Each landing foot stays planted until it leaves. A path point behind the body
   * reverses it. The chest keeps `facing` while the feet follow the path. Wind,
   * water and slopes lean the body; water, loose ground and a load slow it.
   *
   * Cases: turning in place (no path, a `facing` target); a defensive slide
   * (`shuffle`, fast); strafing with a weapon (`walk`, `facing` a target); a
   * belly crawl (`prone`); hopscotch (`hop`); a child's skip (`skip` with
   * `profile`); wading, wind and snow (`medium`); a laden walk (`load`); rough
   * ground or stepping stones (`ground`); a chase along a planned route
   * (`path`).
   *
   * Result: the base over the phases; a plant per foot between its landings;
   * events `leftHeelStrike1`, `rightHeelStrike1` and on, the markers
   * `AutoMovieMotionHumanCut.phase` matches. It ends `standing`, or `lying` when
   * `prone`. It reports no defaults. Skill scales the pace; a seed varies the
   * steps.
   *
   * Modeled on Motion-Matching `57b7250`, `controller.cpp`: desired velocity and
   * strafe facing. Source: Froude scaling (Alexander 1984); load and pace (Pandolf
   * et al. 1977).
   *
   * @param context The occurrence's context.
   * @param props The phases, mode, path, facing, medium, load and window.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` when entered off the
   *   feet, or not prone for `prone`: stand or lie first; `parameter` on `speed`
   *   beyond the mode's, with the feasible range: change it or the mode; `reach`
   *   on `ground` where no foothold fits a step: choose another path; `parameter`
   *   on `end` shorter than the travel, with the earliest second: end it later.
   * @todo Not implemented: any mode but `walk`, a live `facing`, a `turn`, a
   *   `moving` start or stop, `ground`, `medium`, `load` and `profile` throw, and
   *   skill and seed are not read yet.
   */
  export function locomote<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.ILocomote<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareLocomote(context, props).place(props);
  }

  /**
   * Prepare a foot schedule and its end before laying out the action's clock.
   * Each placement reuses that route and foot schedule.
   *
   * @param context The occurrence's context.
   * @param props The locomotion's route and parameters, as in {@link locomote}.
   * @returns The schedule's end and its placement command.
   * @throws {AutoMovieMotionHumanRefusal} As {@link locomote} refuses.
   */
  export function prepareLocomote(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IMeasureLocomote,
  ): IAutoMovieMotionHumanStep.IPreparedLocomotion {
    if (!walksPlainly(props))
      return pendingAuthoringMember("AutoMovieMotionHumanStep.locomote", [
        context,
        props,
      ]);
    const { plan }: IPlannedWalk = AutoMovieMotionHumanRefusal.unwrap(
      planHumanWalk(context, props),
    );
    return {
      end: plan.end,
      place: <Instant extends string>(
        window: IAutoMovieMotionHumanStep.ILocomoteWindow<Instant>,
      ): IAutoMovieMotionHumanPreparedPart =>
        placeWalk(context, plan, props, window),
    };
  }

  function placeWalk<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    plan: IPlannedWalk["plan"],
    props: IAutoMovieMotionHumanStep.IMeasureLocomote,
    window: IAutoMovieMotionHumanStep.ILocomoteWindow<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = window.phases.time(window.start);
    const end: number = window.phases.time(window.end);
    const arrival: number = start + plan.end;
    if (end < arrival)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "end",
        value: end,
        feasible: {
          kind: "range",
          minimum: arrival,
          maximum: null,
          unit: "s",
        },
        reason: `the walk takes ${plan.end} s from ${start} s, and its window ends at ${end} s`,
        fix: "end the window later, by the walk's prepared duration",
      });
    const entered: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases: window.phases });
    return joinHumanParts([
      {
        ...entered,
        contacts: entered.contacts.filter(
          (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
            contact.part !== "leftFoot" && contact.part !== "rightFoot",
        ),
      },
      prepareHumanWalk(context, plan, props, start, window.phases.end),
    ]);
  }

  /**
   * Read a locomotion's seconds and footfalls for this body.
   *
   * Use it for standalone inspection of the route's footfalls. Use
   * {@link prepareLocomote} when that route also supplies the prepared
   * locomotion. The inputs are `locomote`'s own.
   *
   * Modeled on towr `d6c6787`, `parameters.h`: phase durations.
   *
   * @param context The occurrence's context.
   * @param props The mode, path, speed, medium and load.
   * @returns The measure, or why it cannot be taken: `parameter` on `speed`, or
   *   `reach` on `ground` where no foothold fits a step.
   * @todo Not implemented: any mode but `walk`, a live `facing`, a `turn`, a
   *   `moving` start or stop, `ground`, `medium`, `load` and `profile` throw, and
   *   skill and seed are not read yet.
   */
  export function measureLocomote(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IMeasureLocomote,
  ): IAutoMovieMotionHumanStep.ILocomoteMeasure {
    if (!walksPlainly(props))
      return pendingAuthoringMember("AutoMovieMotionHumanStep.measureLocomote", [
        context,
        props,
      ]);
    const planned: IPlannedWalk | IAutoMovieMotionHumanMeasureFailure =
      planHumanWalk(context, props);
    return planned.success
      ? {
          success: true,
          duration: planned.plan.end,
          footfalls: planned.plan.steps.map(
            (
              step: IHumanWalkStep,
            ): IAutoMovieMotionHumanStep.ILocomoteFootfall => ({
              side: step.side,
              time: step.lands,
              point: AutoMovieEngineVector3.horizontal(step.ankle),
            }),
          ),
        }
      : planned;
  }

  /**
   * Step onto a moving support, off one, or from one to another.
   *
   * Use it to board a boat, a cart, a train or a moving walkway. Both supports may
   * move. To stay on a carrier afterwards use `AutoMovieMotionHumanBase.ride`; for
   * steps on fixed ground use `locomote`.
   *
   * The leading foot lands on its frame at `time` with that frame's velocity, the
   * weight moves over it, and the trailing foot lands at `end`. Each foot then
   * stays planted in its support's frame.
   *
   * Cases: boarding a boat or train; stepping off a moving walkway; stepping
   * between two carts.
   *
   * Result: every channel over the phases; a plant per foot in its support's
   * frame; a grip window per hand; events `lead` and `boarded`. It ends
   * `standing`. It reports no defaults. Skill and seed change nothing.
   *
   * Modeled on JoltPhysics `7f019b7`, `Jolt/Physics/Character/CharacterBase.h`:
   * ground velocity.
   *
   * @param context The occurrence's context.
   * @param props The phases, landings, leading foot, instants and grips.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `onto` beyond a step at `time`,
   *   with the distance: board nearer; `parameter` on `time` when the instants do
   *   not increase: order them; `affordance` on `hands` for a site the prop lacks:
   *   name a grip.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function board<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IBoard<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionRide and AutoMovieEngineMotionKeyCurve.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanStep.board",
      [context, props],
    );
  }
}

/*
 * A stair step's relative duration: the cadence's own step at every skill,
 * scattered from step to step, more for a novice than for an elite.
 */
const STAIR_STEP: IAutoMovieMotionHumanVariation.IRange = {
  key: "stairs.step",
  novice: 1,
  elite: 1,
  unit: "",
  source: {
    type: "provisional",
    missing:
      "the step-to-step variability of stair stepping time by skill; level walking's stride time varies by a few per cent (Hausdorff 2005)",
  },
  axis: "timing",
  scatter: [0.06, 0.03],
  style: 0,
};

/*
 * A goal's needed step and its horizontal direction from the entry root.
 */
interface INeed {
  step: number;
  direction: IAutoMovieVector3;
}

/*
 * One capture step: the foot, its lift and landing seconds, and where it
 * leaves and lands.
 */
interface ICaptureSwing {
  side: AutoMovieHumanSide;
  start: number;
  end: number;
  departure: IAutoMovieMotionHumanFoot.IPlacement;
  arrival: IAutoMovieMotionHumanFoot.IPlacement;
}

/* Where both feet stand from a second on, until the next swing lands. */
interface ICaptureStood {
  time: number;
  left: IAutoMovieMotionHumanFoot.IPlacement;
  right: IAutoMovieMotionHumanFoot.IPlacement;
}

/* A capture step and where both feet stand once it has landed. */
interface ICaptureStep {
  swing: ICaptureSwing;
  stood: ICaptureStood;
}

/* A foot, its contact's part and its own swings, in order. */
interface ICaptureFoot {
  side: AutoMovieHumanSide;
  part: "leftFoot" | "rightFoot";
  swings: readonly ICaptureSwing[];
}

/*
 * The limb that carries an effector to its goal, for `stance`'s reach reads:
 * a hand, elbow or forearm on its arm, a foot or knee on its leg, a held
 * prop on the arm whose hand holds it at the entry.
 */
function limbOf(
  effector: IAutoMovieMotionHumanEffector,
  holds: IAutoMovieMotionHumanActionContext["entry"]["holds"],
): IAutoMovieMotionHumanReach.Limb {
  switch (effector.type) {
    case "hand":
    case "elbow":
    case "forearm":
      return effector.side === "left" ? "leftArm" : "rightArm";
    case "foot":
    case "knee":
    case "shin":
      return effector.side === "left" ? "leftLeg" : "rightLeg";
    case "held":
      if (holds.left === effector.prop) return "leftArm";
      if (holds.right === effector.prop) return "rightArm";
      break;
    case "head":
    case "pelvis":
    case "back":
    case "worn":
      break;
  }
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "goals",
    value: effector.type,
    reason: `a ${effector.type} goal is carried by no limb a stance can bring within reach`,
    fix: "give stance hand, foot, knee, elbow, forearm or held-prop goals",
  });
}

/*
 * Whether a locomotion is a walk over level ground, unburdened, whose heading
 * is the path's or a fixed one: the locomotion `planHumanWalk` plans.
 */
function walksPlainly(
  props: IAutoMovieMotionHumanStep.IMeasureLocomote,
): boolean {
  return (
    props.mode === "walk" &&
    (typeof props.facing !== "object" ||
      props.facing.type === "yaw" ||
      props.facing.type === "world") &&
    props.turn === undefined &&
    props.entry !== "moving" &&
    props.stop !== "moving" &&
    props.ground === undefined &&
    props.medium === undefined &&
    props.load === undefined &&
    props.profile === undefined
  );
}
