import {
  AutoMovieEngineMotionStack,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionInfluence,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRoot } from "../compose/internal/AutoMovieMotionHumanRoot";
import { HumanTrunkPose } from "../compose/internal/HumanTrunkPose";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../posture/internal/HumanFrame";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { minimizeHumanBrent } from "../posture/internal/minimizeHumanBrent";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Moves the body above the legs: a lean, a turn about the vertical, a crouch
 * into the knees, a bow from the hips, a counterbalance under a limb held out,
 * and the one lean an act needs to keep its goals within reach.
 *
 * Use it whenever the trunk moves over planted feet. A body leaving its feet (a
 * fall, a tip, a carry) is `AutoMovieMotionHumanPose.root`'s; the gaze and a
 * head roll are `AutoMovieMotionHumanLook`'s; angles added to a few joints with
 * no trunk geometry are `AutoMovieMotionHumanPose.add`'s. Skill and seed change
 * nothing here: every value is stated or read from the defaults.
 *
 * Every command takes the act's phases and an influence over two of their
 * instants. Its angle, depth or shift at a second is the stated value times the
 * influence's weight there, minimum-jerk on each ramp (Flash and Hogan 1985),
 * so it starts from the posture it is given, holds its value times the peak
 * between the ramps, and is gone by the window's close. The planted legs keep
 * their goals throughout: a command that moves the hips lowers the root until
 * both legs reach their feet, so the feet stay on their plants.
 *
 * The lean, the turn, the crouch and the bow claim their channels exclusively,
 * as primitives: an act holds at most one of them on the trunk at a time. The
 * counterbalance and `within` are modifiers, so they adjust whatever the
 * primitives left. A lean that keeps goals within reach is never solved by the
 * command that asks it: the command lists its goals in its part's `leans`, and
 * `AutoMovieMotionHumanAuthoring.act` solves one `within` over every part's
 * goals.
 *
 * The spine's share of a lean comes from the defaults `trunk.share.lumbar`,
 * `trunk.share.thoracic` and `trunk.share.cervical` (Esola et al. 1996, Spine
 * 21:71), and the reach a goal may use from `reach.margin` when the goal states
 * none; each part reports the defaults it read. The turn's split (0.4 lumbar,
 * 0.6 thoracic) is provisional; missing: a measured split of axial rotation
 * between the lumbar and thoracic spine.
 */
export namespace AutoMovieMotionHumanTrunk {
  /**
   * Leans the trunk along a direction by an angle, or by the least lean that
   * keeps goals within reach.
   *
   * Use it for a lean over planted feet: a recoil from a threat (`toward` a
   * target with `away`, `share: "hips"`), a lean toward a listener, a lean that
   * lets the hands reach a table (`within`). For a deep forward bend from the
   * hips use `bow`; for sinking into the knees use `crouch`; for a body tipping
   * off its feet use `AutoMovieMotionHumanPose.root`.
   *
   * With `toward` and `angle`, the lean is shared between the pelvis and the
   * spine as `share` says (`rhythm` when absent: the lumbopelvic rhythm of
   * Esola et al. 1996 forward, a pelvic tilt in any other direction), and the
   * hips travel `shift` metres along it. A direction read from a target is the
   * horizontal direction from the hips to the target's origin, measured on the
   * posture at the window's opening when `frozen` and at every second when
   * `live`. With `within`, the command lists the goals in its part's `leans`,
   * with the window's opening, full weight, last full weight and close as their
   * `from`, `at`, `until` and `to`; the act's `within` solves them.
   *
   * The stated lean is a primitive on the root and the trunk, and on the head
   * when the spine share gives the cervical joint a weight; another part may
   * not claim those channels over the window. A lean with a spine share reports
   * the defaults `trunk.share.lumbar`, `trunk.share.thoracic` and
   * `trunk.share.cervical`. The part names no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the direction and angle, the share,
   *   the hips' travel and the goals kept within reach.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `toward` or `angle`
   *   when only one of the two is given (fix: give both, or neither with goals
   *   in `within`), or when neither is given with no goals (fix: give a
   *   direction and an angle, or the goals); on `angle` when it is not positive
   *   (fix: give a positive angle and point `toward` where the lean goes), or
   *   when the share's joints cannot take it from the posture at the window's
   *   opening, with `feasible` the largest angle they take along that direction
   *   (fix: lean less, or use `share: "hips"`).
   */
  export function lean<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ILean<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const influence: IAutoMovieMotionInfluence = props.phases.influence(props);
    if ((props.toward === undefined) !== (props.angle === undefined))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: props.toward === undefined ? "toward" : "angle",
        value: props.toward ?? props.angle,
        reason: "a stated lean needs both a direction and an angle",
        fix: "give toward and angle together, or neither with goals in within",
      });
    const goals: readonly IAutoMovieMotionHumanEffectorGoal[] =
      props.within ?? [];
    if (props.toward === undefined && goals.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "toward",
        value: props.toward,
        reason: "the lean names no direction, no angle and no goal",
        fix: "give toward and angle, or the goals the lean keeps within reach",
      });
    if (props.angle !== undefined && !(props.angle > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "angle",
        value: props.angle,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "degrees",
          open: "minimum",
        },
        reason: `a lean of ${props.angle} degrees is not positive`,
        fix: "give a positive angle and point toward where the lean goes",
      });
    const share: IAutoMovieMotionHumanTrunk.Share = props.share ?? "rhythm";
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    // The spine's shares are read only when the spine takes part of the lean.
    const weights: HumanTrunkPose.ISpinal =
      props.toward === undefined || share === "hips"
        ? { lumbar: 0, thoracic: 0, cervical: 0 }
        : {
            lumbar: defaulted(context, "trunk.share.lumbar", uses),
            thoracic: defaulted(context, "trunk.share.thoracic", uses),
            cervical: defaulted(context, "trunk.share.cervical", uses),
          };
    return part({
      primitives:
        props.toward === undefined || props.angle === undefined
          ? []
          : [
              stated(context, {
                toward: props.toward,
                angle: props.angle,
                share,
                shift: props.shift ?? 0,
                weights,
                influence,
              }),
            ],
      defaults: uses,
      leans: goals.map(
        (
          goal: IAutoMovieMotionHumanEffectorGoal,
        ): IAutoMovieMotionHumanAuthoring.ILean => ({
          goal,
          from: influence.from,
          at: influence.from + influence.rise,
          until: influence.to - influence.fall,
          to: influence.to,
        }),
      ),
    });
  }

  /**
   * Leans the trunk by the least forward hinge about the hip joints that keeps
   * every goal of an act within reach: the lean
   * `AutoMovieMotionHumanAuthoring.act` adds once over every part's `leans`.
   *
   * A law rarely calls it: `act` calls it with the goals every part listed. To
   * ask for such a lean, give the goals to `lean`'s `within`, or let the
   * reaching part list them. For a stated angle use `lean` with `toward`.
   *
   * A goal's hinge at a second of its hold is the least that brings its hand
   * within its margin of the arm's reach (`IAutoMovieMotionGoal.margin`: a
   * share of the arm's length, or the reach at the elbow's least flexion; the
   * defaults' `reach.margin` when absent), in closed form on the posture so far
   * at that second, so the lean follows the goal and straightens as it comes
   * nearer. Before `at` the goal's hinge is the one at `at`, and after `until`
   * the one at `until`. The hinge at a second is the largest over the goals of
   * each goal's hinge times its weight there: 0 at `from`, rising minimum-jerk
   * to 1 at `at`, 1 until `until`, falling back to 0 at `to`. The weight's rate
   * is 0 at `at` and `until`, but a goal that moves through them carries its
   * own rate into the lean. The hip joints stay where they are, so the legs
   * keep their goals.
   *
   * When the act is prepared, each goal's largest need over its hold is found
   * on a grid of 16 intervals refined by Brent's method (Brent 1973), and the
   * goal is refused there if the hips' flexion cannot give it.
   *
   * The part is one `aim`-stage modifier on the root and the trunk, named
   * `trunk.within`, and lists no `leans` of its own; it reports the default
   * `reach.margin` when a goal states no margin, and names no events. A part
   * with no goals has no modifier.
   *
   * @param context The occurrence's context.
   * @param props The goals, each over its window, in part order.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on
   *   `leans[i].goal.effector` for an effector other than a hand (fix: lean for
   *   a hand goal, or state the lean with `toward` and `angle`); `reach` on
   *   `leans[i].goal.target` when no hinge within the hips' remaining flexion
   *   brings that hand within its reach (fix: step or kneel closer first).
   */
  export function within(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.IWithin,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    if (props.leans.length === 0) return part({});
    props.leans.forEach(
      (lean: IAutoMovieMotionHumanAuthoring.ILean, i: number): void => {
        if (lean.goal.effector.type !== "hand")
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `leans[${i}].goal.effector`,
            value: lean.goal.effector.type,
            reason: `the trunk keeps only a hand within reach, not a ${lean.goal.effector.type}`,
            fix: "lean for a hand goal, or state the lean with toward and angle",
          });
      },
    );
    const influence: IAutoMovieMotionInfluence = {
      from: Math.min(
        ...props.leans.map(
          (lean: IAutoMovieMotionHumanAuthoring.ILean): number => lean.from,
        ),
      ),
      to: Math.max(
        ...props.leans.map(
          (lean: IAutoMovieMotionHumanAuthoring.ILean): number => lean.to,
        ),
      ),
      // Each goal's own weight ramps its hinge, so the whole stays at one
      // and the output equals the posture before it at both ends.
      rise: 0,
      fall: 0,
      peak: 1,
    };
    // Each goal's reach is fixed with the plan: its own margin, or the
    // defaults' least elbow flexion when it gives none.
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const least: number | undefined = props.leans.some(
      (lean: IAutoMovieMotionHumanAuthoring.ILean): boolean =>
        lean.goal.margin === undefined,
    )
      ? defaulted(context, "reach.margin", uses)
      : undefined;
    const reaches: readonly number[] = props.leans.map(
      (lean: IAutoMovieMotionHumanAuthoring.ILean): number =>
        armReach(
          context,
          lean.goal.margin ?? { type: "bend", least: least ?? 0 },
        ),
    );
    const modifier: IAutoMovieMotionHumanModifier = {
      name: "trunk.within",
      stage: "aim",
      channels: ["root", "trunk"],
      influence,
      prepare: (prepare: IAutoMovieMotionHumanModifier.IPrepare): void =>
        props.leans.forEach(
          (lean: IAutoMovieMotionHumanAuthoring.ILean, i: number): void =>
            admitWithin(
              context,
              lean,
              reaches[i]!,
              prepare.before,
              `leans[${i}].goal.target`,
            ),
        ),
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        const hinge: number = props.leans.reduce(
          (
            most: number,
            lean: IAutoMovieMotionHumanAuthoring.ILean,
            i: number,
          ): number => {
            const weight: number = held(lean, write.seconds);
            return weight === 0
              ? most
              : Math.max(
                  most,
                  weight *
                    needed(
                      context,
                      lean,
                      reaches[i]!,
                      write.before,
                      Math.min(
                        lean.until ?? lean.to,
                        Math.max(lean.at, write.seconds),
                      ),
                    ),
                );
          },
          0,
        );
        return hinge === 0
          ? write.posture
          : HumanTrunkPose.lean(context.body, write.posture, hinge);
      },
    };
    return part({ modifiers: [modifier], defaults: uses });
  }

  /**
   * Turns the trunk about the vertical by a yaw, or toward a target.
   *
   * Use it for a twist of the trunk over planted feet: a wind-up, a turn toward
   * a neighbour, the trunk's part of a throw. For a turn of the whole body on
   * its feet use a step; for a gaze that recruits the trunk as it needs, use
   * `AutoMovieMotionHumanLook.at`.
   *
   * The yaw is a twist shared by the lumbar and thoracic joints, 0.4 and 0.6,
   * each within its range; where one reaches its range, the other takes the
   * rest. A target's yaw is the azimuth of its origin from the hips' facing,
   * read on the posture at the window's opening when `frozen` and at every
   * second when `live`. With `righting`, the neck and the head take the turn
   * back within their ranges, half each, so the head keeps facing where it did
   * (the head-righting reflex).
   *
   * The part is a primitive on the trunk, and on the head with `righting`; it
   * reports no defaults and names no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the yaw or target and the righting.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `by.degrees` or
   *   `by.target` when the lumbar and thoracic joints cannot take the yaw from
   *   the posture at the window's opening, with `feasible` the yaw they take on
   *   that side (fix: turn less, or turn the feet with a step first).
   */
  export function turn<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ITurn<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const influence: IAutoMovieMotionInfluence = props.phases.influence(props);
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const righting: boolean = props.righting ?? false;
    const direction: IDirection = prepareDirection(
      context,
      props.by.type === "yaw" ? undefined : props.by,
      influence.from,
    );
    function yaw(
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      before?: IAutoMovieMotionHumanPrimitive.Reader,
    ): number {
      return props.by.type === "yaw"
        ? props.by.degrees
        : direction.azimuth(posture, seconds, before);
    }
    return part({
      primitives: [
        {
          channels: righting ? ["trunk", "head"] : ["trunk"],
          from: influence.from,
          to: influence.to,
          prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
            const opening: IAutoMovieMotionHumanPosture = before(
              influence.from,
            );
            direction.prepare(opening, before);
            const asked: number =
              yaw(opening, influence.from, before) * influence.peak;
            const room: number = HumanTrunkPose.twistRoom(
              body,
              opening,
              Math.sign(asked),
              TURN,
            );
            if (Math.abs(asked) > room)
              throw new AutoMovieMotionHumanRefusal({
                kind: "parameter",
                axis: props.by.type === "yaw" ? "by.degrees" : "by.target",
                value: asked,
                feasible: {
                  kind: "range",
                  minimum: asked < 0 ? -room : 0,
                  maximum: asked < 0 ? 0 : room,
                  unit: "degrees",
                },
                reason: `the lumbar and thoracic joints turn ${room.toFixed(1)} degrees that way from where they stand, short of the ${Math.abs(asked).toFixed(1)} asked`,
                fix: "turn less, or turn the feet with a step first",
              });
          },
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
            before?: IAutoMovieMotionHumanPrimitive.Reader,
          ): IAutoMovieMotionHumanPosture => {
            const weight: number = AutoMovieEngineMotionStack.weight(
              influence,
              seconds,
            );
            return weight === 0
              ? posture
              : HumanTrunkPose.twist(
                  body,
                  posture,
                  yaw(posture, seconds, before) * weight,
                  TURN,
                  righting,
                );
          },
        },
      ],
    });
  }

  /**
   * Lowers the hips into the knees, inclining the trunk forward over them by
   * the lumbopelvic rhythm.
   *
   * Use it for a squat, a crouch, the dip before a jump or a load taken into
   * the legs: give the depth as a knee flexion (`{ type: "knee", degrees }`,
   * about 100 for a parallel squat and 150 for a deep one, Escamilla 2001) so
   * one depth fits every body, or in metres when a height is what matters. For
   * a bow with straight legs use `bow`; for kneeling, sitting or lying use
   * `AutoMovieMotionHumanBase`.
   *
   * The legs are planted where the posture at the window's opening puts the
   * feet, so the knees bend under the sinking hips whatever the action before
   * left: a stance with leg goals, or legs held by joint angles alone. The
   * pelvis takes no more of the inclination than the planted legs' hip flexion
   * leaves it, and the spine takes the rest.
   *
   * A depth in metres lowers the hips by it and moves them `back`. A knee depth
   * (`IAutoMovieMotionHumanTrunk.IKnee`) tilts the shank by the crouching
   * ankle's dorsiflexion (28 degrees, Hyodo et al. 2017) plus the heel lift and
   * the thigh by the rest of the knee flexion, places the hip joints over the
   * ankles from the leg's two lengths, and on the way down lets the heel rise
   * about the toes' joint once the ankle reaches its range; its inclination
   * stops where the lumbar and thoracic joints' reach ends once the pelvis has
   * no room. Its joints keep the measured order of a bodyweight squat's descent
   * (Zawadka et al. 2020, J Sports Sci Med 19:500): the pelvis reaches its tilt
   * at 0.66 of the rise and the ankle its dorsiflexion at 0.88, each then
   * holding, while the knee, the hips and the spine take the whole rise. Every
   * joint returns over the one fall, since the ascent's order was not
   * measured.
   *
   * The part is a primitive on the root, the trunk and the planted legs; it
   * reports no defaults and names no events. A balance shift over the feet is
   * `AutoMovieMotionHumanBalance.keep`'s, added as its own part.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the depth, the inclination, the hips'
   *   travel back and the planted legs.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `depth` or `pitch`
   *   when it is negative (fix: give 0 or more); on `depth.degrees` when a knee
   *   depth is not positive (fix: give the knee's flexion in positive degrees),
   *   or when its thigh leaves the hip's flexion range no room, with `feasible`
   *   the deepest knee flexion the heels allow (fix: crouch less deep, or raise
   *   the heels with `heels: "up"`); on `back` or `legs` given with a knee
   *   depth, which places the hips by the legs' geometry and plants both (fix:
   *   omit them, or give the depth in metres).
   */
  export function crouch<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ICrouch<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const influence: IAutoMovieMotionInfluence = props.phases.influence(props);
    const knee: IAutoMovieMotionHumanTrunk.IKnee | undefined =
      typeof props.depth === "number" ? undefined : props.depth;
    for (const [axis, value] of [
      ["depth", typeof props.depth === "number" ? props.depth : 0],
      ["pitch", props.pitch],
    ] as const)
      if (!(value >= 0))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis,
          value,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: null,
            unit: axis === "depth" ? "m" : "degrees",
          },
          reason: `a crouch's ${axis} of ${value} is negative`,
          fix: "give a depth and an inclination of 0 or more",
        });
    if (knee !== undefined) admitKnee(props, knee);
    const legs: readonly AutoMovieHumanSide[] = props.legs ?? ["left", "right"];
    // The heel lift and the leg's angles of a knee depth, refused now: they
    // read the range table alone.
    const heel: number = knee?.heels === "up" ? HumanTrunkPose.CROUCH_HEEL : 0;
    const angles: HumanTrunkPose.IKneeAngles | undefined =
      knee === undefined
        ? undefined
        : HumanTrunkPose.kneeAngles(knee.degrees, heel, "depth.degrees");
    const pitch: number =
      knee === undefined
        ? props.pitch
        : Math.min(props.pitch, HumanTrunkPose.kneeInclineReach());
    function prepared(standing: IAutoMovieMotionHumanPosture): Lower {
      if (angles === undefined) {
        // No balance shift is added: a law asks
        // `AutoMovieMotionHumanBalance.keep` for one.
        const lower: ReturnType<typeof HumanTrunkPose.prepareCrouch> =
          HumanTrunkPose.prepareCrouch(
            {
              body: context.body,
              standing,
              depth: typeof props.depth === "number" ? props.depth : 0,
              pitch,
              back: props.back,
              legs,
            },
            null,
          );
        return (
          posture: IAutoMovieMotionHumanPosture,
          seconds: number,
        ): IAutoMovieMotionHumanPosture =>
          lower(posture, AutoMovieEngineMotionStack.weight(influence, seconds));
      }
      const atShare: HumanTrunkPose.KneeAtShare = HumanTrunkPose.kneeLegs({
        body: context.body,
        yaw: standing.yaw,
        heel,
        dorsiflexion: angles.dorsiflexion,
        shankTilt: angles.shankTilt,
        thighTilt: angles.thighTilt,
        standing,
      });
      // The ankle and the pelvis each reach their peak early in the descent
      // and hold it; the knee, the hips and the spine take the whole descent.
      // The rise is the descent; the ascent was not measured, so every joint
      // returns on the one fall.
      const ankle: IAutoMovieMotionInfluence = {
        ...influence,
        rise: influence.rise * HumanTrunkPose.CROUCH_ANKLE_PEAK,
      };
      const pelvis: IAutoMovieMotionInfluence = {
        ...influence,
        rise: influence.rise * HumanTrunkPose.CROUCH_PELVIS_PEAK,
      };
      return (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
        resolution?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[3],
      ): IAutoMovieMotionHumanPosture =>
        atShare(posture, {
          knee: AutoMovieEngineMotionStack.weight(influence, seconds),
          ankle: AutoMovieEngineMotionStack.weight(ankle, seconds),
          pelvis: AutoMovieEngineMotionStack.weight(pelvis, seconds),
        })(pitch, resolution);
    }
    let lower: Lower | undefined;
    return part({
      primitives: [
        {
          channels: [
            "root",
            "trunk",
            ...legs.map(
              (side: AutoMovieHumanSide): AutoMovieMotionHumanChannel =>
                `${side}Leg`,
            ),
          ],
          from: influence.from,
          to: influence.to,
          prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
            // The feet are read once, where the posture at the window's
            // opening puts them.
            lower = prepared(before(influence.from));
          },
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
            before?: IAutoMovieMotionHumanPrimitive.Reader,
            resolution?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[3],
          ): IAutoMovieMotionHumanPosture => {
            lower ??= prepared(before?.(influence.from) ?? posture);
            return lower(posture, seconds, resolution);
          },
        },
      ],
    });
  }

  /**
   * Brings a head point to a goal with the spine and the neck: a kiss, a chin
   * on a partner's shoulder, the back of the head or a temple against a
   * partner.
   *
   * Use it when the head itself makes a contact. For a gaze with no contact use
   * `AutoMovieMotionHumanLook.at`; for a head roll use
   * `AutoMovieMotionHumanLook.tilt`.
   *
   * The head point is the goal's `IHead` effector (the forehead, the crown, the
   * mouth, the chin or the back of the head), held to the goal's frame from
   * `at` to `until`; a site on another performer is read `live`, a reaction
   * delay earlier. The spine and neck chain is solved under its joints' limits
   * by a chain reach, cold-started from the posture before it at each second,
   * and the chain leaves the posture before it from `from` to `at` and returns
   * to it from `until` to `to` on minimum-jerk ramps. Skill and seed change
   * nothing here.
   *
   * The part is a primitive on the trunk and the head.
   *
   * @param context The occurrence's context.
   * @param props The phases, the head goal and its instants.
   * @returns The part.
   * @throws {Error} Always: this member is declared but not implemented, and no
   *   law may call it.
   */
  export function head<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.IHead<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanTrunk.head (waits on L39's AutoMovieEngineMotionChain.reach)",
      "M1",
      [context, props],
    );
  }

  /**
   * Bows from the hips: the body above the hip joints pitches forward about
   * them, the hips move `back`, the legs keep their goals, and the head stays
   * on the trunk's line.
   *
   * Use it for a bow, a forward hinge with straight knees, or a lean over a
   * table at the hips. For a lean shared with the spine use `lean`; for a bend
   * into the knees use `crouch`. A look during the bow is
   * `AutoMovieMotionHumanLook.at`'s. Skill and seed change nothing here.
   *
   * The part is a primitive on the root and the trunk; it reports no defaults
   * and names no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the pitch and the hips' travel back.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `angle` when it is not
   *   positive (fix: give a positive pitch), or when it passes the hip flexion
   *   the planted legs leave on the posture at the window's opening, with
   *   `feasible` that flexion (fix: bow less, or stand the feet nearer under
   *   the hips).
   */
  export function bow<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.IBow<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const influence: IAutoMovieMotionInfluence = props.phases.influence(props);
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    if (!(props.angle > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "angle",
        value: props.angle,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "degrees",
          open: "minimum",
        },
        reason: `a bow of ${props.angle} degrees is not positive`,
        fix: "give a positive pitch",
      });
    const back: number = props.back ?? 0;
    return part({
      primitives: [
        {
          channels: ["root", "trunk"],
          reads: ["root", "trunk"],
          from: influence.from,
          to: influence.to,
          prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
            const room: number = HumanTrunkPose.pelvisRoom(
              body,
              before(influence.from),
            );
            if (props.angle * influence.peak > room)
              throw new AutoMovieMotionHumanRefusal({
                kind: "parameter",
                axis: "angle",
                value: props.angle,
                feasible: {
                  kind: "range",
                  minimum: 0,
                  maximum: room / influence.peak,
                  unit: "degrees",
                  open: "minimum",
                },
                reason: `the planted legs leave the hips ${room.toFixed(1)} degrees of flexion, short of the ${(props.angle * influence.peak).toFixed(1)} asked`,
                fix: "bow less, or stand the feet nearer under the hips",
              });
          },
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieMotionHumanPosture => {
            const weight: number = AutoMovieEngineMotionStack.weight(
              influence,
              seconds,
            );
            return weight === 0
              ? posture
              : HumanTrunkPose.tip(
                  body,
                  posture,
                  props.angle * weight,
                  back * weight,
                );
          },
        },
      ],
    });
  }

  /**
   * Moves the hips back along the facing under a limb held out ahead (a kick's
   * leg, a load at arm's length) and forward again as it returns, by the least
   * shift that puts the centre of mass of the posture at `at` over the feet
   * where they bear.
   *
   * Use it when a limb held out ahead would tip a standing body: a kick, a load
   * at arm's length, a long reach. For a lean the law states use `lean`; for a
   * general centre-of-mass hold over the feet use
   * `AutoMovieMotionHumanBalance.keep`. Skill and seed change nothing here.
   *
   * The shift is solved once, on the posture so far at `at`: every primitive of
   * the act, so the limb another part holds out is counted. The part is a
   * `balance`-stage modifier on the root, named `trunk.counterbalance` and its
   * window's instants; its influence weighs the shift. It reports no defaults
   * and names no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window and the instant of fullest extension.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `balance` when no place of
   *   the hips the search reaches brings the centre of mass inside the feet
   *   (fix: pitch the trunk less, hold the limbs nearer, or give the body a
   *   support or a step).
   */
  export function counterbalance<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ICounterbalance<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const influence: IAutoMovieMotionInfluence = props.phases.influence(props);
    const at: number = props.phases.at(props.at);
    let back: number = 0;
    return part({
      modifiers: [
        {
          name: `trunk.counterbalance ${props.from}-${props.to}`,
          stage: "balance",
          channels: ["root"],
          influence,
          prepare: (prepare: IAutoMovieMotionHumanModifier.IPrepare): void => {
            back = HumanTrunkPose.balanced(context.body, prepare.before(at));
          },
          write: (
            write: IAutoMovieMotionHumanModifier.IWrite,
          ): IAutoMovieMotionHumanPosture =>
            AutoMovieMotionHumanRoot.place(write.posture, {
              point: { x: 0, y: 0, z: -back },
              yaw: 0,
            }),
        },
      ],
    });
  }
}

/*
 * The turn's spine weights: the chest's share of a trunk turn
 * (`HumanTrunkPose.CHEST`, provisional) and the lumbar spine the rest.
 */
const TURN: Readonly<HumanTrunkPose.ISpinal> = {
  lumbar: 1 - HumanTrunkPose.CHEST,
  thoracic: HumanTrunkPose.CHEST,
  cervical: 0,
};

/*
 * How many intervals of a goal's hold `within` reads to bracket the second of
 * its largest need before Brent's method refines it: fine enough that a
 * reach's hold, under a second, is read every few frames at 24 fps.
 */
const GRID: number = 16;

/*
 * The time tolerance of that refinement, seconds: a millisecond, a quarter of
 * a 240 fps frame.
 */
const BRENT_SECONDS: number = 1e-3;

/*
 * The fields a part may carry; every other field is empty.
 */
interface IPartFields {
  primitives?: readonly IAutoMovieMotionHumanPrimitive[];
  modifiers?: readonly IAutoMovieMotionHumanModifier[];
  leans?: readonly IAutoMovieMotionHumanAuthoring.ILean[];
  defaults?: readonly IAutoMovieMotionHumanDefault.IUse[];
}

/*
 * A stated lean's resolved inputs.
 */
interface IStated {
  toward: IAutoMovieMotionHumanTrunk.Toward;
  angle: number;
  share: IAutoMovieMotionHumanTrunk.Share;
  shift: number;
  weights: HumanTrunkPose.ISpinal;
  influence: IAutoMovieMotionInfluence;
}

/*
 * A direction's azimuth from the facing, read as the command's target and
 * tracking say.
 */
interface IDirection {
  /*
   * Read what a frozen target or a heading needs, on the posture at the
   * window's opening.
   */
  prepare(
    opening: IAutoMovieMotionHumanPosture,
    before: IAutoMovieMotionHumanPrimitive.Reader,
  ): void;

  /*
   * The azimuth at a second, degrees about +Y from the posture's facing,
   * positive toward the performer's left.
   */
  azimuth(
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
    before?: IAutoMovieMotionHumanPrimitive.Reader,
  ): number;
}

/*
 * A crouch's posture at a share of its depth, with the write's resolution.
 */
type Lower = (
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  resolution?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[3],
) => IAutoMovieMotionHumanPosture;

/*
 * Refuse a knee depth's own domain: a knee flexion that is not positive, and
 * the travel back or the planted legs that only a depth in metres reads.
 */
function admitKnee(
  props: IAutoMovieMotionHumanTrunk.ICrouch<string>,
  knee: IAutoMovieMotionHumanTrunk.IKnee,
): void {
  if (!(knee.degrees > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "depth.degrees",
      value: knee.degrees,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "degrees",
        open: "minimum",
      },
      reason: `a knee flexion of ${knee.degrees} degrees is not positive`,
      fix: "give the knee's flexion at the lowest pose in positive degrees",
    });
  if (props.back !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "back",
      value: props.back,
      reason:
        "a knee depth places the hips over the ankles by the legs' own geometry",
      fix: "omit back, or give the depth in metres",
    });
  if (props.legs !== undefined && props.legs.length !== 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "legs",
      value: props.legs,
      reason: "a knee depth bends both legs together",
      fix: "omit legs, or give the depth in metres",
    });
}
/*
 * A part carrying the given writers and leans and nothing else.
 */
function part(fields: IPartFields): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: fields.primitives ?? [],
    modifiers: fields.modifiers ?? [],
    events: [],
    claims: [],
    defaults: fields.defaults ?? [],
    leans: fields.leans ?? [],
    attachments: [],
  };
}

/*
 * A numeric default's value for this occurrence, its use recorded.
 */
function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  uses.push(valued.use);
  // Every key read here holds a number; only the recourse ladder holds a list.
  return typeof valued.value === "number" ? valued.value : 0;
}

/*
 * A stated lean's primitive: the direction and angle shared as the share says,
 * then the hips' travel and the root lowered onto the planted legs.
 */
function stated(
  context: IAutoMovieMotionHumanActionContext,
  props: IStated,
): IAutoMovieMotionHumanPrimitive {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const influence: IAutoMovieMotionInfluence = props.influence;
  const direction: IDirection = prepareDirection(
    context,
    props.toward.type === "target" ? props.toward : undefined,
    influence.from,
    props.toward.type === "heading" ? props.toward.azimuth : 0,
  );
  return {
    channels:
      props.share !== "hips" && props.weights.cervical > 0
        ? ["root", "trunk", "head"]
        : ["root", "trunk"],
    from: influence.from,
    to: influence.to,
    prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
      const opening: IAutoMovieMotionHumanPosture = before(influence.from);
      direction.prepare(opening, before);
      admit(
        body,
        opening,
        props,
        direction.azimuth(opening, influence.from, before),
      );
    },
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      before?: IAutoMovieMotionHumanPrimitive.Reader,
      resolution?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[3],
    ): IAutoMovieMotionHumanPosture => {
      const weight: number = AutoMovieEngineMotionStack.weight(
        influence,
        seconds,
      );
      if (weight === 0) return posture;
      const azimuth: number =
        (direction.azimuth(posture, seconds, before) * Math.PI) / 180;
      const angle: number = props.angle * weight;
      const forward: number = angle * Math.cos(azimuth);
      const side: number = angle * Math.sin(azimuth);
      const travel: number = props.shift * weight;
      return HumanTrunkPose.settle(
        body,
        shared(body, posture, props, forward, side),
        {
          x: travel * Math.sin(azimuth),
          y: 0,
          z: travel * Math.cos(azimuth),
        },
        undefined,
        resolution,
      );
    },
  };
}

/*
 * A forward and a side lean shared as the share says. A side lean positive
 * toward the performer's left rolls the pelvis to the left, a negative roll.
 * Under the rhythm the pelvis takes its share of a forward lean up to its
 * room and the spine takes the rest in the spine's shares, each joint within
 * its range; any other direction is the pelvis's alone.
 */
function shared(
  body: IAutoMovieMotionHumanActionContext["body"],
  posture: IAutoMovieMotionHumanPosture,
  props: IStated,
  forward: number,
  side: number,
): IAutoMovieMotionHumanPosture {
  if (props.share === "hips")
    return HumanTrunkPose.pivot(body, posture, { pitch: forward, roll: -side });
  if (props.share === "spine")
    return HumanTrunkPose.bend(body, posture, forward, side, props.weights);
  const pelvis: number = HumanTrunkPose.pelvisPitch(
    forward,
    HumanTrunkPose.pelvisRoom(body, posture),
  );
  return HumanTrunkPose.pivot(
    body,
    HumanTrunkPose.bend(body, posture, forward - pelvis, 0, props.weights),
    { pitch: pelvis, roll: -side },
  );
}

/*
 * Refuse a stated lean the share's joints cannot take at its peak from the
 * posture at the window's opening: the spine's room on each axis, the spine's
 * room left after the pelvis's rhythm share, or the hips' flexion room.
 */
function admit(
  body: IAutoMovieMotionHumanActionContext["body"],
  opening: IAutoMovieMotionHumanPosture,
  props: IStated,
  azimuth: number,
): void {
  const radians: number = (azimuth * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  const asked: number = props.angle * props.influence.peak;
  // The largest angle along this direction each axis allows.
  let largest: number = Infinity;
  if (props.share === "spine") {
    if (Math.abs(cosine) > 0)
      largest = Math.min(
        largest,
        HumanTrunkPose.bendRoom(
          body,
          opening,
          0,
          Math.sign(cosine),
          props.weights,
        ) / Math.abs(cosine),
      );
    if (Math.abs(sine) > 0)
      largest = Math.min(
        largest,
        HumanTrunkPose.bendRoom(
          body,
          opening,
          1,
          Math.sign(sine),
          props.weights,
        ) / Math.abs(sine),
      );
  } else if (cosine > 0) {
    const pelvis: number = HumanTrunkPose.pelvisRoom(body, opening);
    if (props.share === "hips") largest = pelvis / cosine;
    else {
      // The rhythm gives the pelvis 0.64 of a forward lean up to its room
      // and the spine the rest: the spine fills first while the pelvis's
      // share fits its room, and takes everything beyond the room after.
      const spine: number = HumanTrunkPose.bendRoom(
        body,
        opening,
        0,
        1,
        props.weights,
      );
      const rhythm: number = HumanTrunkPose.RHYTHM.pelvis;
      largest =
        (spine / (1 - rhythm) <= pelvis / rhythm
          ? spine / (1 - rhythm)
          : spine + pelvis) / cosine;
    }
  }
  if (asked > largest)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "angle",
      value: props.angle,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: largest / props.influence.peak,
        unit: "degrees",
        open: "minimum",
      },
      reason: `the ${props.share} share takes ${largest.toFixed(1)} degrees of lean that way from where the trunk stands, short of the ${asked.toFixed(1)} asked`,
      fix: "lean less, or share the lean with the hips",
    });
}

/*
 * A direction's reader: a fixed azimuth from the facing at the window's
 * opening, or the horizontal direction from the hips to a target's origin,
 * frozen at the opening or read at every second.
 */
function prepareDirection(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanTrunk.ITarget | undefined,
  opening: number,
  heading: number = 0,
): IDirection {
  const sign: number = target?.away === true ? -1 : 1;
  const live: boolean = target?.track === "live";
  let facing: number | undefined;
  let frozen: IAutoMovieVector3 | undefined;
  function toward(
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
    before?: IAutoMovieMotionHumanPrimitive.Reader,
  ): IAutoMovieVector3 {
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: target!.target, seconds, before },
    );
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(frame.position, hips(context, posture)),
      sign,
    );
  }
  function azimuthOf(
    posture: IAutoMovieMotionHumanPosture,
    world: IAutoMovieVector3,
  ): number {
    const local: IAutoMovieVector3 = HumanFrame.local(
      { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
      world,
    );
    return (Math.atan2(local.x, local.z) * 180) / Math.PI;
  }
  return {
    prepare: (
      posture: IAutoMovieMotionHumanPosture,
      before: IAutoMovieMotionHumanPrimitive.Reader,
    ): void => {
      facing = posture.yaw;
      if (target !== undefined && !live)
        frozen = toward(posture, opening, before);
    },
    azimuth: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      before?: IAutoMovieMotionHumanPrimitive.Reader,
    ): number => {
      if (target === undefined)
        return (facing ?? posture.yaw) + heading - posture.yaw;
      return azimuthOf(
        posture,
        live || frozen === undefined
          ? toward(posture, seconds, before)
          : frozen,
      );
    },
  };
}

/*
 * The hips' world point on a posture: the root plus the rest hips turned by
 * the posture's heading.
 */
function hips(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    posture.root,
    AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      context.body.rest.get("hips")!,
    ),
  );
}

/*
 * A goal's held weight at a second: 0 at its `from`, minimum-jerk to 1 at
 * `at`, 1 until `until` (`to` when absent), back to 0 at `to`.
 */
function held(
  lean: IAutoMovieMotionHumanAuthoring.ILean,
  seconds: number,
): number {
  const until: number = lean.until ?? lean.to;
  return AutoMovieEngineMotionStack.weight(
    {
      from: lean.from,
      to: lean.to,
      rise: lean.at - lean.from,
      fall: lean.to - until,
      peak: 1,
    },
    seconds,
  );
}

/*
 * A hand goal's wrist as the trunk's hinge reads it at a second: the goal's
 * point on its target, its arm and the reach its margin allows. The hand's
 * goal point stands in for its wrist, which lies within a hand's depth of it;
 * the reach owner's measured wrist replaces it once
 * `AutoMovieMotionHumanReach.measure` lands.
 */
function wrist(
  context: IAutoMovieMotionHumanActionContext,
  lean: IAutoMovieMotionHumanAuthoring.ILean,
  reach: number,
  before: IAutoMovieMotionHumanPrimitive.Reader,
  seconds: number,
): HumanTrunkPose.IWrist {
  const effector: IAutoMovieMotionHumanEffectorGoal["effector"] =
    lean.goal.effector;
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    { target: lean.goal.target, seconds, before },
  );
  return {
    // `within` admits hand goals only.
    side: effector.type === "hand" ? effector.side : "right",
    point:
      lean.goal.offset === undefined
        ? frame.position
        : AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(
              frame.rotation,
              lean.goal.offset.position,
            ),
          ),
    rotation: frame.rotation,
    reach,
  };
}

/*
 * The least hinge that keeps one hand goal within its reach at a second of its
 * hold, on the posture so far there, at most the hip flexion the legs leave.
 */
function needed(
  context: IAutoMovieMotionHumanActionContext,
  lean: IAutoMovieMotionHumanAuthoring.ILean,
  reach: number,
  before: IAutoMovieMotionHumanPrimitive.Reader,
  seconds: number,
): number {
  const posture: IAutoMovieMotionHumanPosture = before(seconds);
  return Math.min(
    HumanTrunkPose.hingeNeeded(
      context.body,
      posture,
      wrist(context, lean, reach, before, seconds),
    ),
    HumanTrunkPose.hingeRoom(context.body, posture),
  );
}

/*
 * Refuse a hand goal no hinge within the hips' flexion keeps within reach at
 * some second of its hold. The hinge the goal needs is read on a grid of
 * `GRID` intervals over the hold; the grid's largest is refined by Brent's
 * method between its neighbours, so a peak between grid seconds is found, and
 * the second of the largest need is judged by the hinge's own refusal.
 */
function admitWithin(
  context: IAutoMovieMotionHumanActionContext,
  lean: IAutoMovieMotionHumanAuthoring.ILean,
  reach: number,
  before: IAutoMovieMotionHumanPrimitive.Reader,
  field: string,
): void {
  const until: number = lean.until ?? lean.to;
  function need(seconds: number): number {
    return HumanTrunkPose.hingeNeeded(
      context.body,
      before(seconds),
      wrist(context, lean, reach, before, seconds),
    );
  }
  function judge(seconds: number): void {
    HumanTrunkPose.hingeWithin(
      context.body,
      before(seconds),
      [wrist(context, lean, reach, before, seconds)],
      context.subject,
      field,
    );
  }
  if (until <= lean.at) {
    judge(lean.at);
    return;
  }
  const step: number = (until - lean.at) / GRID;
  let worst: number = 0;
  let most: number = -Infinity;
  for (let i: number = 0; i <= GRID; ++i) {
    const value: number = need(lean.at + i * step);
    if (value > most) {
      most = value;
      worst = i;
    }
  }
  // A grid second no turn reaches is refused there; otherwise the peak is
  // refined between the grid's neighbours of its largest.
  if (most === Infinity) {
    judge(lean.at + worst * step);
    return;
  }
  const found: ReturnType<typeof minimizeHumanBrent> = minimizeHumanBrent(
    (seconds: number): number => -need(seconds),
    lean.at + Math.max(0, worst - 1) * step,
    lean.at + Math.min(GRID, worst + 1) * step,
    BRENT_SECONDS,
  );
  judge(-found.value > most ? found.at : lean.at + worst * step);
}

/*
 * The shoulder-to-hand distance a margin lets the arm use, metres: a share of
 * the arm's length, or the reach at the elbow's least flexion by the law of
 * cosines.
 */
function armReach(
  context: IAutoMovieMotionHumanActionContext,
  margin: NonNullable<IAutoMovieMotionHumanEffectorGoal["margin"]>,
): number {
  const upper: number = context.body.measure.upperArm;
  const fore: number = context.body.measure.forearm;
  if (margin.type === "share") return margin.share * (upper + fore);
  // The elbow's flexion φ leaves the shoulder and wrist sqrt(u² + f² +
  // 2uf cos φ) apart: the whole arm at φ = 0.
  const flexion: number = (margin.least * Math.PI) / 180;
  return Math.sqrt(
    upper * upper + fore * fore + 2 * upper * fore * Math.cos(flexion),
  );
}
