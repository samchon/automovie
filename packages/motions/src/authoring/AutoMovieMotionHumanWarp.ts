import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionWarp,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWarp,
  IAutoMovieMotionInfluence,
  IAutoMovieMotionWarp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../posture/internal/HumanHand";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { humanFrameScope } from "./internal/humanFrameScope";

/**
 * Aligns an authored motion to a target that may move, over a window, without
 * re-deriving the motion: motion warping (Witkin and Popović 1995; Unreal's
 * Motion Warping; `AutoMovieEngineMotionWarp`).
 *
 * A `displace` warp adds the displacement between the motion's landing and the
 * target by the minimum-jerk share of the window's time, so no velocity or
 * acceleration step appears at either end; a `skew` warp adds it by the share
 * of the window's authored path length travelled, so a pause gains none; a
 * `scale` warp scales the path's travel per axis about where the window opens
 * (its velocity scaled inside the window, so it steps at both ends as Unreal's
 * scale warp does). The mask weighs each axis (Unity's
 * `MatchTargetWeightMask`). The target is read through
 * `AutoMovieMotionHumanFrame` at every second up to the landing instant, so a
 * moving target is followed, and held as it was there from then on; the
 * displacement holds in full from the landing instant to the action's end.
 */
export namespace AutoMovieMotionHumanWarp {
  /**
   * The whole motion, carried rigidly by its root, aligned to a target by an
   * instant; a `warp`-stage modifier on the root and the limbs.
   *
   * The landing is the root's frame, or the named bone's (`point`), on the
   * posture so far at the landing instant; the turn about world +Y matches the
   * target's heading or faces its origin (`mask.turn`), taken about the root,
   * and the named bone then lands on the target exactly. The turn completes
   * `mask.rotationRate` times faster than the translation.
   *
   * The body moves as one: its root and every limb goal in the world go with
   * the displacement, except a planted goal already planted at the same point
   * as the window opens, which stays, its limb re-solved onto it. A goal
   * attached to a bone (`on`) rides its bone, and a digit's goal, a contact of
   * its own, stays. A posture turned whole (`rotation`) keeps its turn about
   * its own point, the warp composed after it, so the root lands and faces in
   * the world as an unturned posture would.
   *
   * Use it to bring a whole authored movement (a step, a vault, a mount) onto
   * a place it must end at; to move one hand or foot only, use `effector`,
   * and to plan the travel itself, `AutoMovieMotionHumanStep`. Skill and seed
   * change nothing here. It follows Witkin and Popović, "Motion Warping"
   * (SIGGRAPH 1995), with the skew warp of Unreal Engine's Motion Warping
   * and the per-axis weights of Unity's `MatchTargetWeightMask`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the target, the point, the window, the mode and
   *   the mask.
   * @returns The part: one `warp`-stage modifier on the root and the four
   *   limbs, claiming no channel, emitting no events and reporting no
   *   defaults.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) when the
   *   landing instant is not after the opening instant (fix: name a landing
   *   instant after the opening instant); `parameter` (axis `mask`) for a
   *   weight outside [0, 1] (fix: give every translation and rotation weight
   *   in [0, 1]); `parameter` (axis `mask.rotationRate`) for a rotation rate
   *   below 1 (fix: give a rotation rate of 1 or more).
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function root<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWarp.IRoot<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const at: number = window(props.phases.at(props.at), from);
    const mask: IAutoMovieMotionWarp.IMask | undefined = admitted(props.mask);
    const mode: IAutoMovieMotionWarp.Mode = props.mode ?? "displace";
    const rate: number = mask?.rotationRate ?? 1;
    interface IPrepared {
      landing: IAutoMovieRigidTransform;
      pivot: IAutoMovieVector3 | undefined;
      opening: IAutoMovieVector3;
      end: IAutoMovieVector3;
      skew: ((seconds: number) => number) | undefined;
      plants: Partial<Record<AutoMovieHumanLimb, IAutoMovieVector3>>;
    }
    let prepared: IPrepared | undefined;
    function prepare(
      before: (seconds: number) => IAutoMovieMotionHumanPosture,
    ): IPrepared {
      const path = (seconds: number): IAutoMovieVector3 =>
        world(before(seconds));
      const end: IAutoMovieVector3 = path(at);
      return (prepared = {
        landing: copied(
          AutoMovieMotionHumanFrame.at(context, {
            target: props.point ?? { type: "root" },
            seconds: at,
            before,
          }),
        ),
        pivot: props.point === undefined ? undefined : end,
        opening: path(from),
        end,
        skew:
          mode === "skew"
            ? AutoMovieEngineMotionWarp.skew(path, from, at, STEP)
            : undefined,
        plants: planted(before(from)),
      });
    }
    const modifier: IAutoMovieMotionHumanModifier = {
      name: `warp.root.${props.from}.${props.at}`,
      stage: "warp",
      channels: ["root", "leftArm", "rightArm", "leftLeg", "rightLeg"],
      influence: holding(from, props.phases.duration),
      prepare: (input: IAutoMovieMotionHumanModifier.IPrepare): void => {
        prepare((seconds: number) => input.before(seconds));
      },
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        if (write.seconds <= from) return write.posture;
        const before = (seconds: number): IAutoMovieMotionHumanPosture =>
          write.before(seconds);
        const ready: IPrepared = prepared ?? prepare(before);
        const target: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
          context,
          { target: props.target, seconds: Math.min(write.seconds, at), before },
        );
        const warp: IAutoMovieMotionWarp.IDisplacement =
          AutoMovieEngineMotionWarp.displacement(
            ready.landing,
            target,
            mask,
            ready.pivot,
          );
        const now: IAutoMovieVector3 = world(write.posture);
        return carried(
          write.posture,
          warp.yaw *
            AutoMovieEngineMotionWarp.turn(from, at, write.seconds, rate),
          AutoMovieEngineVector3.subtract(
            moved({
              mode,
              now,
              translation: warp.translation,
              opening: ready.opening,
              landing: ready.end,
              skew: ready.skew,
              from,
              at,
              seconds: write.seconds,
            }),
            now,
          ),
          ready.plants,
        );
      },
    };
    return part(modifier);
  }

  /**
   * An effector's authored path aligned to a target over a window, the
   * displacement added in the chosen frame and the limb refitted to the warped
   * path; a `reach`-stage modifier on the effector's limb.
   *
   * The effector is a hand surface (the palm when absent), or a foot's
   * bearing point (the sole when absent). The displacement from the effector's place on the posture so
   * far at the landing instant to the target's origin, masked in the target's
   * axes, is read in the chosen frame there (`world`, the root's, or the
   * shoulder girdle's on the effector's side) and carried with that frame at
   * every other second, so a warp in the root's frame turns with the body; a
   * scale warp scales in world axes. Only the effector's position is warped;
   * the mask's rotation fields do not apply, a hand's or foot's rotation being
   * its grip's or plant's. The limb's goal is the posture's own, moved, its
   * elbow or knee moved alike; where the posture states the limb in joints,
   * the posed hand or foot moved, its rotation kept. A goal attached to a bone
   * (`on`) is moved in its bone's frame, and a swivel seed is kept, so the
   * elbow or knee stays on the branch the law planned. The effector follows
   * the warped path to a nanometre: where the limb's fit gives way on the
   * hand's or foot's rotation, so that moving the wrist or ankle does not move
   * the effector alike, the goal is moved again by what the effector still
   * misses. A shift within that nanometre leaves the posture as authored.
   *
   * Use it to land an authored hand or foot path on a target that moved (a
   * catch's hand onto a ball off its line, a foot onto a step); to reach a
   * target from scratch, use `AutoMovieMotionHumanReach`, and to move the
   * whole body, `root`. Skill and seed change nothing here. It follows
   * Witkin and Popović, "Motion Warping" (SIGGRAPH 1995), with the skew warp
   * of Unreal Engine's Motion Warping.
   *
   * @param context The occurrence's context.
   * @param props The phases, the effector, the target, the window, the frame,
   *   the mode and the mask.
   * @returns The part: one `reach`-stage modifier on the effector's arm or
   *   leg, claiming no channel, emitting no events and reporting no
   *   defaults.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) when the
   *   landing instant is not after the opening instant (fix: name a landing
   *   instant after the opening instant); `parameter` (axis `effector`) for
   *   an effector that is not a hand or a foot (fix: warp a hand or a foot,
   *   or warp the root with a point); `parameter` (axis `mask`) for a weight
   *   outside [0, 1] (fix: give every translation weight in [0, 1]); and,
   *   when read, `reach` (axis `target`) where the limb cannot bring the
   *   effector onto its warped path (fix: warp to a target the limb can
   *   reach with its hand or foot turned as authored).
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function effector<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWarp.IEffector<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const at: number = window(props.phases.at(props.at), from);
    const mask: IAutoMovieMotionWarp.IMask | undefined = admitted(props.mask);
    const mode: IAutoMovieMotionWarp.Mode = props.mode ?? "displace";
    if (props.effector.type !== "hand" && props.effector.type !== "foot")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "effector",
        value: props.effector,
        reason: `a ${props.effector.type} has no limb goal a warp can move`,
        fix: "warp a hand or a foot, or warp the root with a point",
      });
    const side: AutoMovieHumanSide = props.effector.side;
    const foot: boolean = props.effector.type === "foot";
    const limb: AutoMovieHumanLimb = foot ? `${side}Leg` : `${side}Arm`;
    const end: AutoMovieHumanoidBone = foot ? `${side}Foot` : `${side}Hand`;
    const middle: AutoMovieHumanoidBone = foot
      ? `${side}LowerLeg`
      : `${side}LowerArm`;
    const surface: IAutoMovieMotionHumanHand.Surface =
      props.effector.type === "hand"
        ? (props.effector.surface ?? "palm")
        : "palm";
    const frame: "world" | "root" | "shoulder" = props.frame ?? "world";
    // Only the bones a read needs are resolved exactly: the hand and its
    // digits for a hand surface, the shoulder for its frame, the end and
    // middle joints for a posed goal, a goal's own bone.
    const hand: readonly AutoMovieHumanoidBone[] = foot
      ? []
      : [end, ...DIGITS.flatMap((d) => AutoMovieEngineKinematics.humanoidDigitBones(`${side}${d}`))];
    const shoulder: AutoMovieHumanoidBone = `${side}Shoulder`;
    function bones(
      posture: IAutoMovieMotionHumanPosture,
      names: readonly AutoMovieHumanoidBone[],
    ): ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
      return humanFrameScope.posed(context.body, posture, new Set(names));
    }
    const socket: AutoMovieHumanoidSocket | undefined =
      props.effector.type === "foot"
        ? `${props.effector.point ?? "sole"}${side === "left" ? "Left" : "Right"}`
        : undefined;
    function point(
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      posed?: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    ): IAutoMovieVector3 {
      return {
        ...(socket !== undefined
          ? AutoMovieMotionHumanFrame.at(context, {
              target: { type: "site", site: socket },
              seconds,
              before: () => posture,
            }).position
          : HumanHand.frame(
              context.body,
              posed ?? bones(posture, hand),
              side,
              surface,
            ).point),
      };
    }
    function axes(
      posture: IAutoMovieMotionHumanPosture,
      posed?: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    ): IAutoMovieQuaternion {
      if (frame === "world") return AutoMovieEngineQuaternion.identity();
      if (frame === "root") return rooted(posture).rotation;
      return {
        ...(posed ?? bones(posture, [shoulder])).get(shoulder)!.worldRotation,
      };
    }
    interface IPrepared {
      landing: IAutoMovieVector3;
      axes: IAutoMovieQuaternion;
      opening: IAutoMovieVector3;
      skew: ((seconds: number) => number) | undefined;
    }
    let prepared: IPrepared | undefined;
    function prepare(
      before: (seconds: number) => IAutoMovieMotionHumanPosture,
    ): IPrepared {
      const path = (seconds: number): IAutoMovieVector3 =>
        point(before(seconds), seconds);
      // The landing's point and frame share one resolve of that second.
      const landed: IAutoMovieMotionHumanPosture = before(at);
      const posed: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        bones(landed, frame === "shoulder" ? [...hand, shoulder] : hand);
      return (prepared = {
        landing: point(landed, at, posed),
        axes: axes(landed, posed),
        opening: path(from),
        skew:
          mode === "skew"
            ? AutoMovieEngineMotionWarp.skew(path, from, at, STEP)
            : undefined,
      });
    }
    /*
     * A goal moved by a world shift: in its bone's frame when attached, before
     * the posture's whole-body turn when in the world.
     */
    function shifted(
      posture: IAutoMovieMotionHumanPosture,
      goal: IAutoMovieHumanLimbGoal,
      shift: IAutoMovieVector3,
    ): IAutoMovieHumanLimbGoal {
      const local: IAutoMovieVector3 =
        goal.on !== undefined
          ? AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.inverse(
                bones(posture, [goal.on]).get(goal.on)!.worldRotation,
              ),
              shift,
            )
          : unturned(posture, shift);
      const { family, ...rest } = goal;
      return {
        ...rest,
        point: AutoMovieEngineVector3.add(goal.point, local),
        bend: AutoMovieEngineVector3.add(goal.bend, local),
        ...(family === undefined
          ? {}
          : {
              family: {
                ...family,
                at: (values: readonly number[]): IAutoMovieHumanLimbGoal =>
                  shifted(posture, family.at(values), shift),
              },
            }),
      };
    }
    /*
     * The limb's posed hand or foot, as a world goal before the posture's
     * whole-body turn, moved by a world shift.
     */
    function posed(
      posture: IAutoMovieMotionHumanPosture,
      shift: IAutoMovieVector3,
    ): IAutoMovieHumanLimbGoal {
      const placed: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        bones(posture, [end, middle]);
      const back = (p: IAutoMovieVector3): IAutoMovieVector3 =>
        posture.rotation === undefined
          ? p
          : AutoMovieEngineVector3.add(
              posture.rotation.about,
              unturned(
                posture,
                AutoMovieEngineVector3.subtract(p, posture.rotation.about),
              ),
            );
      const rotation: IAutoMovieQuaternion = placed.get(end)!.worldRotation;
      return {
        point: back(
          AutoMovieEngineVector3.add(placed.get(end)!.worldPosition, shift),
        ),
        bend: back(
          AutoMovieEngineVector3.add(placed.get(middle)!.worldPosition, shift),
        ),
        rotation:
          posture.rotation === undefined
            ? { ...rotation }
            : AutoMovieEngineQuaternion.normalize(
                AutoMovieEngineQuaternion.multiply(
                  AutoMovieEngineQuaternion.inverse(posture.rotation.turn),
                  rotation,
                ),
              ),
      };
    }
    const modifier: IAutoMovieMotionHumanModifier = {
      name: `warp.${limb}.${props.from}.${props.at}`,
      stage: "reach",
      channels: [limb],
      influence: holding(from, props.phases.duration),
      prepare: (input: IAutoMovieMotionHumanModifier.IPrepare): void => {
        prepare((seconds: number) => input.before(seconds));
      },
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        if (write.seconds <= from) return write.posture;
        const before = (seconds: number): IAutoMovieMotionHumanPosture =>
          write.before(seconds);
        const ready: IPrepared = prepared ?? prepare(before);
        const target: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
          context,
          { target: props.target, seconds: Math.min(write.seconds, at), before },
        );
        const whole: IAutoMovieVector3 = AutoMovieEngineMotionWarp.displacement(
          { position: ready.landing, rotation: target.rotation },
          target,
          { translation: mask?.translation, rotation: 0 },
        ).translation;
        const now: IAutoMovieVector3 = point(write.posture, write.seconds);
        let shift: IAutoMovieVector3;
        if (mode === "scale") {
          shift = AutoMovieEngineVector3.subtract(
            moved({
              mode,
              now,
              translation: whole,
              opening: ready.opening,
              landing: ready.landing,
              skew: undefined,
              from,
              at,
              seconds: write.seconds,
            }),
            now,
          );
        } else
          shift = AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.multiply(
                axes(write.posture),
                AutoMovieEngineQuaternion.inverse(ready.axes),
              ),
              whole,
            ),
            ready.skew?.(write.seconds) ??
              AutoMovieEngineMotionWarp.share(from, at, write.seconds),
          );
        // The goal moved by the shift, then by what the effector still misses
        // where the limb's fit gives way on the hand's or foot's rotation.
        const desired: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          now,
          shift,
        );
        const goal: IAutoMovieHumanLimbGoal | undefined =
          write.posture.limbs[limb];
        if (AutoMovieEngineVector3.length(shift) <= FIT_TOLERANCE)
          return write.posture;
        let warped: IAutoMovieMotionHumanPosture = fitted(
          write.posture,
          goal === undefined
            ? posed(write.posture, shift)
            : shifted(write.posture, goal, shift),
        );
        let miss: IAutoMovieVector3 = shift;
        for (let i: number = 0; i < FIT_ROUNDS; ++i) {
          miss = AutoMovieEngineVector3.subtract(
            desired,
            point(warped, write.seconds),
          );
          if (AutoMovieEngineVector3.length(miss) <= FIT_TOLERANCE)
            return warped;
          warped = fitted(
            warped,
            shifted(warped, warped.limbs[limb]!, miss),
          );
        }
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "target",
          value: desired,
          reason: `the ${foot ? "foot" : "hand"} cannot follow its warped path at ${write.seconds} s: it misses by ${AutoMovieEngineVector3.length(miss)} m`,
          fix: "warp to a target the limb can reach with its hand or foot turned as authored",
        });
      },
    };
    /*
     * A posture whose limb takes a goal.
     */
    function fitted(
      posture: IAutoMovieMotionHumanPosture,
      goal: IAutoMovieHumanLimbGoal,
    ): IAutoMovieMotionHumanPosture {
      return { ...posture, limbs: { ...posture.limbs, [limb]: goal } };
    }
    return part(modifier);
  }
}

/*
 * The authored path's sampling interval for a skew warp's length, seconds: a
 * film frame at 120 frames a second, finer than any displayed rate.
 */
const STEP: number = 1 / 120;

/*
 * How closely an effector warp's hand or foot follows its warped path, metres,
 * and the rounds of refitting it takes at most: where the limb's fit gives way
 * on the hand's or foot's rotation, the end joint is moved again by what the
 * effector still misses, a contraction that gains about a decimal digit a
 * round.
 */
const FIT_TOLERANCE: number = 1e-9;
const FIT_ROUNDS: number = 16;

/*
 * The distance within which a planted goal counts as the plant it was as the
 * window opened, metres: equal up to rounding.
 */
const SAME_PLANT: number = 1e-9;

/*
 * The digits whose bones a hand surface may be read on.
 */
const DIGITS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;

/*
 * Rotations about world +Y, degrees.
 */
const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/*
 * A landing instant after its opening one, refused otherwise.
 */
function window(at: number, from: number): number {
  if (at <= from)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: at,
      feasible: {
        kind: "range",
        minimum: from,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: "a warp lands after its window opens",
      fix: "name a landing instant after the opening instant",
    });
  return at;
}

/*
 * A mask whose weights lie in [0, 1] and whose rotation rate is at least 1,
 * refused otherwise.
 */
function admitted(
  mask: IAutoMovieMotionWarp.IMask | undefined,
): IAutoMovieMotionWarp.IMask | undefined {
  if (mask === undefined) return undefined;
  const weights: readonly number[] = [
    ...(mask.translation === undefined
      ? []
      : [mask.translation.x, mask.translation.y, mask.translation.z]),
    ...(mask.rotation === undefined ? [] : [mask.rotation]),
  ];
  if (weights.some((w: number) => !(w >= 0 && w <= 1)))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "mask",
      value: mask,
      reason: "a mask weighs each axis between none and all of the warp",
      fix: "give every translation and rotation weight in [0, 1]",
    });
  if (mask.rotationRate !== undefined && !(mask.rotationRate >= 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "mask.rotationRate",
      value: mask.rotationRate,
      reason: "a turn cannot complete after the translation it lands with",
      fix: "give a rotation rate of 1 or more",
    });
  return mask;
}

/*
 * A warp's influence: full from its opening to the action's end; its own
 * share brings the displacement in, so the weight's step at the opening moves
 * nothing.
 */
function holding(from: number, duration: number): IAutoMovieMotionInfluence {
  return { from, to: duration, rise: 0, fall: 0, peak: 1 };
}

/*
 * A frame copied out of a reader's borrowed result.
 */
function copied(frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
  return { position: { ...frame.position }, rotation: { ...frame.rotation } };
}

/*
 * A posture's root frame in the world: its root turned by its yaw, pitch and
 * roll, carried round its whole-body turn when it has one.
 */
function rooted(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieRigidTransform {
  const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
  return {
    position: world(posture),
    rotation:
      posture.rotation === undefined
        ? heading
        : AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(posture.rotation.turn, heading),
          ),
  };
}

/*
 * A posture's root position in the world.
 */
function world(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
  if (posture.rotation === undefined) return { ...posture.root };
  const { about: point, turn } = posture.rotation;
  return AutoMovieEngineVector3.add(
    point,
    AutoMovieEngineQuaternion.rotateVector(
      turn,
      AutoMovieEngineVector3.subtract(posture.root, point),
    ),
  );
}

/*
 * A world vector taken back through a posture's whole-body turn, so a world
 * goal moved by the result moves by the vector once turned.
 */
function unturned(
  posture: IAutoMovieMotionHumanPosture,
  vector: IAutoMovieVector3,
): IAutoMovieVector3 {
  return posture.rotation === undefined
    ? vector
    : AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(posture.rotation.turn),
        vector,
      );
}

/*
 * The points of a posture's planted world goals.
 */
function planted(
  posture: IAutoMovieMotionHumanPosture,
): Partial<Record<AutoMovieHumanLimb, IAutoMovieVector3>> {
  const plants: Partial<Record<AutoMovieHumanLimb, IAutoMovieVector3>> = {};
  for (const [limb, goal] of Object.entries(posture.limbs) as [
    AutoMovieHumanLimb,
    IAutoMovieHumanLimbGoal | undefined,
  ][])
    if (goal?.planted === true && goal.on === undefined)
      plants[limb] = { ...goal.point };
  return plants;
}

/*
 * A posture carried rigidly in the world: turned by `yaw` degrees about world
 * +Y through its root and moved by `delta`, its world goals with it except the
 * plants that stay.
 *
 * Unturned, the root moves and the yaw adds; each moving goal goes round the
 * root and moves. Turned whole by R about a, the turn becomes Y·R about the
 * same point and the root and the moving goals move by the one offset e with
 * a + Y·R·(p + e − a) = pivot + Y·(a + R·(p − a) − pivot) + delta for every
 * point p, that is e = (Y·R)⁻¹·(Y·(a − pivot) − (a − pivot) + delta).
 */
function carried(
  posture: IAutoMovieMotionHumanPosture,
  yaw: number,
  delta: IAutoMovieVector3,
  plants: Partial<Record<AutoMovieHumanLimb, IAutoMovieVector3>>,
): IAutoMovieMotionHumanPosture {
  const pivot: IAutoMovieVector3 = world(posture);
  const y: IAutoMovieQuaternion = about(yaw);
  const whole: IAutoMovieMotionHumanPosture["rotation"] = posture.rotation;
  const arm: IAutoMovieVector3 | undefined =
    whole === undefined
      ? undefined
      : AutoMovieEngineVector3.subtract(whole.about, pivot);
  const offset: IAutoMovieVector3 | undefined =
    whole === undefined || arm === undefined
      ? undefined
      : AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(y, whole.turn),
          ),
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineQuaternion.rotateVector(y, arm),
              arm,
            ),
            delta,
          ),
        );
  function move(p: IAutoMovieVector3): IAutoMovieVector3 {
    return offset !== undefined
      ? AutoMovieEngineVector3.add(p, offset)
      : AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            pivot,
            AutoMovieEngineQuaternion.rotateVector(
              y,
              AutoMovieEngineVector3.subtract(p, pivot),
            ),
          ),
          delta,
        );
  }
  function goal(g: IAutoMovieHumanLimbGoal): IAutoMovieHumanLimbGoal {
    const { family, ...rest } = g;
    return {
      ...rest,
      point: move(g.point),
      bend: move(g.bend),
      ...(offset !== undefined || g.rotation === undefined
        ? {}
        : {
            rotation: AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(y, g.rotation),
            ),
          }),
      ...(family === undefined
        ? {}
        : {
            family: {
              ...family,
              at: (values: readonly number[]): IAutoMovieHumanLimbGoal =>
                goal(family.at(values)),
            },
          }),
    };
  }
  const limbs: IAutoMovieMotionHumanPosture.LimbGoals = {};
  for (const [limb, g] of Object.entries(posture.limbs) as [
    AutoMovieHumanLimb,
    IAutoMovieHumanLimbGoal | undefined,
  ][]) {
    if (g === undefined) continue;
    const plant: IAutoMovieVector3 | undefined = plants[limb];
    limbs[limb] =
      g.on !== undefined ||
      (g.planted === true &&
        plant !== undefined &&
        AutoMovieEngineVector3.distance(plant, g.point) <= SAME_PLANT)
        ? g
        : goal(g);
  }
  return {
    ...posture,
    root: move(posture.root),
    limbs,
    ...(whole === undefined
      ? { yaw: posture.yaw + yaw }
      : {
          rotation: {
            ...whole,
            turn: AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(y, whole.turn),
            ),
          },
        }),
  };
}

/*
 * A point to warp and the warp it takes: the mode, the authored point at the
 * second, the whole translation, the path's points at the window's opening
 * and landing, the path share when skewed, and the window's seconds.
 */
interface IMoved {
  mode: IAutoMovieMotionWarp.Mode;
  now: IAutoMovieVector3;
  translation: IAutoMovieVector3;
  opening: IAutoMovieVector3;
  landing: IAutoMovieVector3;
  skew: ((seconds: number) => number) | undefined;
  from: number;
  at: number;
  seconds: number;
}

/*
 * A point of the authored path warped by a mode at a second: moved by the
 * path share (`skew`) or the time share of the translation, or, inside a
 * scale warp's window, its travel from the opening point scaled per axis with
 * the residual moved by the time share; from the landing instant on, moved by
 * the whole translation.
 */
function moved(props: IMoved): IAutoMovieVector3 {
  const warp: IAutoMovieMotionWarp.IDisplacement = {
    translation: props.translation,
    yaw: 0,
  };
  if (props.skew !== undefined)
    return AutoMovieEngineMotionWarp.apply(
      props.now,
      warp,
      props.skew(props.seconds),
    );
  if (props.mode !== "scale" || props.seconds >= props.at)
    return AutoMovieEngineMotionWarp.apply(
      props.now,
      warp,
      AutoMovieEngineMotionWarp.share(props.from, props.at, props.seconds),
    );
  if (props.seconds <= props.from) return props.now;
  const scale: IAutoMovieMotionWarp.IScale = AutoMovieEngineMotionWarp.scale(
    props.opening,
    props.landing,
    AutoMovieEngineVector3.add(props.landing, props.translation),
  );
  return AutoMovieEngineVector3.add(
    {
      x: props.opening.x + scale.factors.x * (props.now.x - props.opening.x),
      y: props.opening.y + scale.factors.y * (props.now.y - props.opening.y),
      z: props.opening.z + scale.factors.z * (props.now.z - props.opening.z),
    },
    AutoMovieEngineVector3.scale(
      scale.rest,
      AutoMovieEngineMotionWarp.share(props.from, props.at, props.seconds),
    ),
  );
}

/*
 * The part of one modifier.
 */
function part(
  modifier: IAutoMovieMotionHumanModifier,
): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: [],
    modifiers: [modifier],
    events: [],
    claims: [],
    defaults: [],
    leans: [],
    attachments: [],
  };
}
