import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionWarp,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanWarp,
  IAutoMovieMotionWarp,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../compose/prepared/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { prepareHumanRootTrack } from "../compose/prepared/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { assembleHumanPosture } from "../posture/internal/assembleHumanPosture";
import { fitHumanLimb } from "../posture/internal/fitHumanLimb";
import { frameHumanBone } from "../compose/prepared/frameHumanBone";
import { placeHumanBeneath } from "../compose/prepared/placeHumanBeneath";
import { HUMAN_POSTURE_LIMBS } from "../posture/internal/HUMAN_POSTURE_LIMBS";
import { humanFrameScope } from "./internal/humanFrameScope";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import { readPreparedRotation } from "../perform/internal/readPreparedRotation";
import { readPreparedVector } from "../perform/internal/readPreparedVector";
import { HumanHand } from "../posture/internal/HumanHand";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { poseBones } from "../posture/internal/poseBones";
import { prepareHumanAdaptiveKnots } from "../posture/internal/prepareHumanAdaptiveKnots";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import type { IHumanLimbBeneath } from "./internal/IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "./internal/IHumanLimbBeneathGoal";
import { humanLimbBeneath } from "./internal/humanLimbBeneath";
import { humanLimbBeneathGoal } from "./internal/humanLimbBeneathGoal";
import { humanNaturalBend } from "./internal/humanNaturalBend";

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
 * `AutoMovieMotionHumanFrame` at every key up to the landing instant, so a
 * moving target is followed, and held as it was there from then on; the
 * displacement holds in full from the landing instant to the action's end.
 *
 * The authored motion is what the parts beneath carry (`context.beneath`,
 * bound by `AutoMovieMotionHumanAuthoring.over`), else the body as it is
 * entered. The warped path is keyed at the window's ends and at the authored
 * curves' own keys, with knots added where the keyed curve would stray from
 * the warped path by more than a film refinement (AutoKnots, Vitenti et al.
 * 2024), each key read once and each limb key fitted once.
 */
export namespace AutoMovieMotionHumanWarp {
  /**
   * The whole motion, carried rigidly by its root, aligned to a target by an
   * instant.
   *
   * The landing is the root's frame, or the named bone's (`point`), at the
   * landing instant; the turn about world +Y matches the target's heading or
   * faces its origin (`mask.turn`), taken about the root, and the named bone
   * then lands on the target exactly. The turn completes `mask.rotationRate`
   * times faster than the translation.
   *
   * The body moves as one: its root and every limb goal held in the world go
   * with the displacement, except a hand or a foot a contact window beneath
   * pins as the window opens, which stays, its limb refitted onto it. A goal
   * held in a live input's frame rides that input and is left as it is.
   *
   * Use it to bring a whole authored movement (a step, a vault, a mount) onto
   * a place it must end at; to move one hand or foot only, use `effector`,
   * and to plan the travel itself, `AutoMovieMotionHumanStep`. Skill and seed
   * change nothing here. It follows Witkin and Popović, "Motion Warping"
   * (SIGGRAPH 1995), with the skew warp of Unreal Engine's Motion Warping
   * and the per-axis weights of Unity's `MatchTargetWeightMask`.
   *
   * @param context The occurrence's context, over the parts it warps.
   * @param props The phases, the target, the point, the window, the mode and
   *   the mask.
   * @returns The part: a root track from the opening instant to the action's
   *   end, and a limb track for each limb a part beneath holds in the world
   *   and no contact pins, claiming no channel, emitting no events and
   *   reporting no defaults.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) when the
   *   landing instant is not after the opening instant (fix: name a landing
   *   instant after the opening instant); `parameter` (axis `mask`) for a
   *   weight outside [0, 1] (fix: give every translation and rotation weight
   *   in [0, 1]); `parameter` (axis `mask.rotationRate`) for a rotation rate
   *   below 1 (fix: give a rotation rate of 1 or more). A limb key the limb
   *   cannot take refuses with the limb fit's kind, its axis under `keys[i]`.
   */
  export function root<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWarp.IRoot<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const from: number = props.phases.at(props.from);
    const at: number = window(props.phases.at(props.at), from);
    const end: number = props.phases.duration;
    const mask: IAutoMovieMotionWarp.IMask | undefined = admitted(props.mask);
    const mode: IAutoMovieMotionWarp.Mode = props.mode ?? "displace";
    const rate: number = mask?.rotationRate ?? 1;
    function path(seconds: number): IAutoMovieVector3 {
      return rootAt(context, seconds).position;
    }
    const landed: IAutoMovieVector3 = path(at);
    const landing: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: props.point ?? { type: "root" }, seconds: at },
    );
    const opening: IAutoMovieVector3 = path(from);
    const skew: ((seconds: number) => number) | undefined =
      mode === "skew"
        ? AutoMovieEngineMotionWarp.skew(path, from, at, STEP)
        : undefined;
    // The root's turn and shift at a second: the displacement to the target
    // as it is read there, brought in by the mode's share.
    function carry(seconds: number): ICarry {
      const target: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
        context,
        { target: props.target, seconds: Math.min(seconds, at) },
      );
      const warp: IAutoMovieMotionWarp.IDisplacement =
        AutoMovieEngineMotionWarp.displacement(
          landing,
          target,
          mask,
          props.point === undefined ? undefined : landed,
        );
      const pivot: IAutoMovieRigidTransform = rootAt(context, seconds);
      return {
        pivot: pivot.position,
        turn: AutoMovieEngineQuaternion.fromAxisAngle(
          { x: 0, y: 1, z: 0 },
          warp.yaw * AutoMovieEngineMotionWarp.turn(from, at, seconds, rate),
        ),
        shift: AutoMovieEngineVector3.subtract(
          moved({
            mode,
            now: pivot.position,
            translation: warp.translation,
            opening,
            landing: landed,
            skew,
            from,
            at,
            seconds,
          }),
          pivot.position,
        ),
      };
    }
    const beneath: readonly IAutoMovieMotionHumanPreparedPart[] =
      context.beneath ?? [];
    const root: ReturnType<typeof lastRoot> = lastRoot(beneath, from);
    const times: readonly number[] = knotted(
      from,
      end,
      [at, ...(root?.type === "root" ? root.position.times : [])],
      (seconds: number): readonly number[] => {
        const moved: ICarry = carry(seconds);
        const placed: IAutoMovieRigidTransform = rootAt(context, seconds);
        const position: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          placed.position,
          moved.shift,
        );
        const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          moved.turn,
          placed.rotation,
        );
        return [
          position.x,
          position.y,
          position.z,
          rotation.x,
          rotation.y,
          rotation.z,
          rotation.w,
        ];
      },
    );
    const carried: ICarry[] = times.map(carry);
    const roots: IAutoMovieRigidTransform[] = times.map(
      (seconds: number): IAutoMovieRigidTransform => rootAt(context, seconds),
    );
    function type(i: number): "stop" | "pass" {
      return i === times.length - 1 ? "stop" : "pass";
    }
    const pinned: readonly AutoMovieHumanLimb[] = pins(beneath, from, end);
    const limbs: IAutoMovieMotionHumanPreparedLimb[] = heldLimbs(
      context,
      from,
      end,
    )
      .filter(({ limb }: IHeldLimb): boolean => !pinned.includes(limb))
      .map((held: IHeldLimb): IAutoMovieMotionHumanPreparedLimb => {
        const window: readonly number[] = times.filter(
          (seconds: number): boolean =>
            seconds >= held.from && seconds <= held.to,
        );
        return prepareHumanLimbTrack({
          from: Math.max(from, held.from),
          to: Math.min(end, held.to),
          body: context.body,
          limb: held.limb,
          keys: window.map((seconds: number, i: number): IHumanLimbKey => {
            const moved: ICarry = carried[times.indexOf(seconds)]!;
            const goal: IAutoMovieRigidTransform = held.read(seconds);
            const point: IAutoMovieVector3 = carriedPoint(moved, goal.position);
            return {
              type: i === window.length - 1 ? "stop" : "pass",
              time: seconds,
              goal: {
                point,
                rotation: AutoMovieEngineQuaternion.multiply(
                  moved.turn,
                  goal.rotation,
                ),
                bend: bendOf(context, held.limb, point, moved),
              },
              pose: context.entry.pose,
            };
          }),
          command: "AutoMovieMotionHumanWarp.root",
          ...(context.work === undefined ? {} : { work: context.work }),
        });
      });
    return prepareHumanPart({
      tracks: [
        prepareHumanRootTrack({
          from,
          to: end,
          position: times.map(
            (seconds: number, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
              type: type(i),
              time: seconds,
              value: AutoMovieEngineVector3.add(
                roots[i]!.position,
                carried[i]!.shift,
              ),
            }),
          ),
          rotation: times.map(
            (seconds: number, i: number): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
              type: type(i),
              time: seconds,
              value: AutoMovieEngineQuaternion.multiply(
                carried[i]!.turn,
                roots[i]!.rotation,
              ),
            }),
          ),
        }),
        ...limbs,
      ],
    });
  }

  /**
   * An effector's authored path aligned to a target over a window, the
   * displacement added in the chosen frame and the limb refitted to the
   * warped path.
   *
   * The effector is a hand surface (the palm when absent), or a foot's
   * bearing point (the sole when absent). The displacement from the
   * effector's place at the landing instant to the target's origin, masked in
   * the target's axes, is read in the chosen frame (`world`, the root's, or
   * the shoulder girdle's on the effector's side, each as the body is
   * entered); a scale warp scales in world axes. Only the effector's position
   * is warped; the mask's rotation fields do not apply, a hand's or foot's
   * rotation being its grip's or plant's. The limb's goal is the one a part
   * beneath holds for it, else its place as the body is entered, moved in the
   * frame that goal is held in and reading the same live input; the hand's or
   * foot's rotation is kept, so the effector lies on the warped path at every
   * key, and an arm's elbow takes its natural pole (Kim, Li, Milutinović and
   * Rosen 2012) and a leg's knee moves with the ankle.
   *
   * Use it to land an authored hand or foot path on a target that moved (a
   * catch's hand onto a ball off its line, a foot onto a step); to reach a
   * target from scratch, use `AutoMovieMotionHumanReach`, and to move the
   * whole body, `root`. Skill and seed change nothing here. It follows
   * Witkin and Popović, "Motion Warping" (SIGGRAPH 1995), with the skew warp
   * of Unreal Engine's Motion Warping.
   *
   * @param context The occurrence's context, over the parts it warps.
   * @param props The phases, the effector, the target, the window, the frame,
   *   the mode and the mask.
   * @returns The part: one limb track on the effector's arm or leg from the
   *   opening instant to the action's end, claiming no channel, emitting no
   *   events and reporting no defaults.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) when the
   *   landing instant is not after the opening instant (fix: name a landing
   *   instant after the opening instant); `parameter` (axis `effector`) for
   *   an effector that is not a hand or a foot (fix: warp a hand or a foot,
   *   or warp the root with a point); `parameter` (axis `mask`) for a weight
   *   outside [0, 1] (fix: give every translation weight in [0, 1]). A key the
   *   limb cannot take refuses with the limb fit's kind, its axis under
   *   `keys[i]` (fix: warp to a target the limb can reach with its hand or
   *   foot turned as authored).
   */
  export function effector<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWarp.IEffector<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const from: number = props.phases.at(props.from);
    const at: number = window(props.phases.at(props.at), from);
    const end: number = props.phases.duration;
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
    const limb: AutoMovieHumanLimb =
      props.effector.type === "foot" ? `${side}Leg` : `${side}Arm`;
    // The effector's point from the wrist or ankle, in the hand's or foot's
    // own frame.
    const lever: IAutoMovieVector3 =
      props.effector.type === "foot"
        ? context.body.surfaces.sockets[
            `${props.effector.point ?? "sole"}${side === "left" ? "Left" : "Right"}`
          ].point
        : HumanHand.offset(
            context.body,
            side,
            props.effector.surface ?? "palm",
          ).point;
    const beneath: IHumanLimbBeneath | undefined = humanLimbBeneath(
      context,
      limb,
      at,
    );
    const entry: IHumanLimbBeneathGoal & { bend: IAutoMovieVector3 } =
      goalAtEntry(context, limb, side);
    function authored(seconds: number): IHumanLimbBeneathGoal {
      return beneath === undefined
        ? entry
        : humanLimbBeneathGoal(context, beneath, seconds);
    }
    function point(seconds: number): IAutoMovieVector3 {
      const goal: IHumanLimbBeneathGoal = authored(seconds);
      return AutoMovieEngineVector3.add(
        goal.world,
        AutoMovieEngineQuaternion.rotateVector(
          goal.frame === undefined
            ? goal.rotation
            : AutoMovieEngineQuaternion.multiply(
                goal.frame.rotation,
                goal.rotation,
              ),
          lever,
        ),
      );
    }
    const landing: IAutoMovieVector3 = point(at);
    const opening: IAutoMovieVector3 = point(from);
    const skew: ((seconds: number) => number) | undefined =
      mode === "skew"
        ? AutoMovieEngineMotionWarp.skew(point, from, at, STEP)
        : undefined;
    // The world shift of the effector at a second.
    function shift(seconds: number): IAutoMovieVector3 {
      const target: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
        context,
        { target: props.target, seconds: Math.min(seconds, at) },
      );
      const whole: IAutoMovieVector3 = AutoMovieEngineMotionWarp.displacement(
        { position: landing, rotation: target.rotation },
        target,
        { translation: mask?.translation, rotation: 0 },
      ).translation;
      if (mode !== "scale")
        return AutoMovieEngineVector3.scale(
          whole,
          skew?.(seconds) ?? AutoMovieEngineMotionWarp.share(from, at, seconds),
        );
      const now: IAutoMovieVector3 = point(seconds);
      return AutoMovieEngineVector3.subtract(
        moved({
          mode,
          now,
          translation: whole,
          opening,
          landing,
          skew: undefined,
          from,
          at,
          seconds,
        }),
        now,
      );
    }
    // A key's goal moved by what the effector still misses where the limb's fit
    // gives way on the hand's or foot's rotation, on the body beneath it.
    function followed(
      seconds: number,
      goal: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion },
    ): IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion } {
      const moved: IAutoMovieVector3 = shift(seconds);
      if (AutoMovieEngineVector3.length(moved) <= FIT_TOLERANCE) return goal;
      const desired: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        point(seconds),
        moved,
      );
      const pose: IAutoMoviePose = assembleHumanPosture(
        context.body,
        prepareHumanBeneath(context)(seconds),
      ).pose;
      let next: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion } =
        goal;
      let miss: IAutoMovieVector3 = moved;
      for (let i: number = 0; i < FIT_ROUNDS; ++i) {
        const end: IAutoMovieResolvedBone = poseBones(
          context.body,
          fitHumanLimb(context.body, pose, limb, next, []).pose,
        )[
          AutoMovieEngineBoneIndex[context.body.chains[limb]!.chain.effector]
        ]!;
        miss = AutoMovieEngineVector3.subtract(
          desired,
          AutoMovieEngineVector3.add(
            end.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(end.worldRotation, lever),
          ),
        );
        if (AutoMovieEngineVector3.length(miss) <= FIT_TOLERANCE) return next;
        next = {
          ...next,
          point: AutoMovieEngineVector3.add(next.point, miss),
          bend: AutoMovieEngineVector3.add(next.bend, miss),
        };
      }
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: desired,
        reason: `the ${props.effector.type} cannot follow its warped path at ${seconds} s: it misses by ${AutoMovieEngineVector3.length(miss)} m`,
        fix: "warp to a target the limb can reach with its hand or foot turned as authored",
      });
    }
    const times: readonly number[] = knotted(
      from,
      end,
      [at, ...(beneath?.track?.position.times ?? [])],
      (seconds: number): readonly number[] => {
        const warped: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          point(seconds),
          shift(seconds),
        );
        return [warped.x, warped.y, warped.z];
      },
    );
    const input: IAutoMovieMotionHumanPreparedInput | undefined =
      beneath?.input;
    return prepareHumanPart({
      tracks: [
        prepareHumanLimbTrack({
          from,
          to: end,
          body: context.body,
          limb,
          ...(input === undefined ? {} : { input: input.name }),
          keys: times.map(
            (seconds: number, i: number): IHumanLimbKey => {
              const goal: IHumanLimbBeneathGoal = authored(seconds);
              const moved: IAutoMovieVector3 = shift(seconds);
              const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
                goal.world,
                moved,
              );
              const bend: IAutoMovieVector3 =
                (props.effector.type === "hand"
                  ? humanNaturalBend(context, side, wrist)
                  : null) ?? AutoMovieEngineVector3.add(entry.bend, moved);
              const world: IAutoMovieHumanLimbGoal & {
                rotation: IAutoMovieQuaternion;
              } = followed(seconds, {
                point: wrist,
                bend,
                rotation:
                  goal.frame === undefined
                    ? goal.rotation
                    : AutoMovieEngineQuaternion.multiply(
                        goal.frame.rotation,
                        goal.rotation,
                      ),
              });
              return {
                type:
                  i === times.length - 1 || (beneath === undefined && seconds === from)
                    ? "stop"
                    : "pass",
                time: seconds,
                goal: {
                  point:
                    goal.frame === undefined
                      ? world.point
                      : AutoMovieEngineRigidTransform.localPoint(
                          goal.frame,
                          world.point,
                        ),
                  rotation: goal.rotation,
                  bend:
                    goal.frame === undefined
                      ? world.bend
                      : AutoMovieEngineRigidTransform.localPoint(
                          goal.frame,
                          world.bend,
                        ),
                },
                pose: context.entry.pose,
                ...(goal.frame === undefined ? {} : { frame: goal.frame }),
              };
            },
          ),
          command: "AutoMovieMotionHumanWarp.effector",
          ...(context.work === undefined ? {} : { work: context.work }),
        }),
      ],
      inputs: input === undefined ? [] : [input],
    });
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
 * The body carried at a second: its root's place, the turn about world +Y
 * through it, and the shift after the turn.
 */
interface ICarry {
  pivot: IAutoMovieVector3;
  turn: IAutoMovieQuaternion;
  shift: IAutoMovieVector3;
}

/*
 * A world point carried with the body: turned about the root and shifted.
 */
function carriedPoint(
  carry: ICarry,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      carry.pivot,
      AutoMovieEngineQuaternion.rotateVector(
        carry.turn,
        AutoMovieEngineVector3.subtract(point, carry.pivot),
      ),
    ),
    carry.shift,
  );
}

/*
 * A carried limb's bend hint: an arm's elbow on its natural pole to the
 * carried wrist, a leg's knee as the body is entered, carried with the body.
 */
function bendOf(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  wrist: IAutoMovieVector3,
  carry: ICarry,
): IAutoMovieVector3 {
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
  return (
    (limb.endsWith("Arm") ? humanNaturalBend(context, side, wrist) : null) ??
    carriedPoint(carry, goalAtEntry(context, limb, side).bend)
  );
}

/*
 * The knot times of a warped path over [from, to]: the window's ends and the
 * required times, and the knots AutoKnots adds where the keyed curve would
 * stray from the path by more than a film refinement (Vitenti, de Simoni,
 * Penna-Lima and Barroso 2024).
 */
function knotted(
  from: number,
  to: number,
  required: readonly number[],
  evaluate: (seconds: number) => readonly number[],
): readonly number[] {
  return prepareHumanAdaptiveKnots({
    from,
    to,
    evaluate,
    tolerance: {
      kind: "absolute",
      absolute: AutoMovieEngineFilmTolerance.REFINEMENT,
    },
    requiredTimes: required.filter(
      (seconds: number): boolean => seconds > from && seconds < to,
    ),
  }).times;
}

/*
 * A limb the parts beneath hold in the world over a window.
 */
interface IHeldLimb {
  /* The limb. */
  limb: AutoMovieHumanLimb;

  /* The window's first second. */
  from: number;

  /* Its last second. */
  to: number;

  /* The wrist's or ankle's frame at a second. */
  read: (seconds: number) => IAutoMovieRigidTransform;
}

/*
 * The limbs the parts beneath hold in the world past a window's start: by a
 * limb track that rides no input, or by a posture's goal that rides no bone.
 */
function heldLimbs(
  context: IAutoMovieMotionHumanActionContext,
  from: number,
  end: number,
): IHeldLimb[] {
  return (context.beneath ?? []).flatMap(
    ({ tracks }: IAutoMovieMotionHumanPreparedPart): IHeldLimb[] =>
      tracks.flatMap((track: IAutoMovieMotionHumanPreparedTrack): IHeldLimb[] =>
        track.to <= from
          ? []
          : track.type === "limb" && track.input === undefined
            ? [
                {
                  limb: track.limb,
                  from: track.from,
                  to: track.to,
                  read: (seconds: number): IAutoMovieRigidTransform => ({
                    position: readPreparedVector(track.position, seconds),
                    rotation: readPreparedRotation(track.rotation, seconds),
                  }),
                },
              ]
            : track.type === "posture"
              ? postureLimbs(context, track, from, end)
              : [],
      ),
  );
}

/*
 * The limbs a posture beneath holds in the world past a window's start, each
 * where the parts beneath place its end.
 */
function postureLimbs(
  context: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedPosture,
  from: number,
  end: number,
): IHeldLimb[] {
  const goals: IAutoMovieMotionHumanPosture["limbs"] = track.read(
    Math.max(from, track.from),
  ).limbs;
  return HUMAN_POSTURE_LIMBS.filter(
    (limb: AutoMovieHumanLimb): boolean =>
      track.channels.includes(limb) &&
      goals[limb] !== undefined &&
      goals[limb].on === undefined,
  ).map(
    (limb: AutoMovieHumanLimb): IHeldLimb => ({
      limb,
      from: track.from,
      to: Math.min(end, track.to),
      read: (seconds: number): IAutoMovieRigidTransform =>
        frameHumanBone(
          placeHumanBeneath(context, seconds),
          context.body.chains[limb]!.chain.effector,
        ),
    }),
  );
}

/*
 * The last track the parts beneath place the body by at a second, a root's or a
 * posture's; none when no part places the body then.
 */
function lastRoot(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  seconds: number,
):
  | IAutoMovieMotionHumanPreparedRoot
  | IAutoMovieMotionHumanPreparedPosture
  | undefined {
  return parts
    .flatMap(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): readonly IAutoMovieMotionHumanPreparedTrack[] => part.tracks,
    )
    .filter(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): track is
        | IAutoMovieMotionHumanPreparedRoot
        | IAutoMovieMotionHumanPreparedPosture =>
        (track.type === "root" ||
          (track.type === "posture" && track.channels.includes("root"))) &&
        track.from <= seconds &&
        seconds <= track.to,
    )
    .at(-1);
}

/*
 * The root's world frame at a second: the root track a part beneath writes
 * then, read in its input's frame, else the body as it is entered.
 */
function rootAt(
  context: IAutoMovieMotionHumanActionContext,
  seconds: number,
): IAutoMovieRigidTransform {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const track: ReturnType<typeof lastRoot> = lastRoot(parts, seconds);
  if (track === undefined)
    return {
      position: context.entry.posture.root,
      rotation: humanPostureHeading(context.entry.posture),
    };
  if (track.type === "posture")
    return humanFrameScope.root(prepareHumanBeneath(context)(seconds));
  const local: IAutoMovieRigidTransform = {
    position: readPreparedVector(track.position, seconds),
    rotation: readPreparedRotation(track.rotation, seconds),
  };
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    track.input === undefined
      ? undefined
      : parts
          .flatMap(
            (
              part: IAutoMovieMotionHumanPreparedPart,
            ): readonly IAutoMovieMotionHumanPreparedInput[] => part.inputs,
          )
          .find(
            (input: IAutoMovieMotionHumanPreparedInput): boolean =>
              input.name === track.input,
          );
  return input === undefined
    ? local
    : AutoMovieEngineRigidTransform.compose(
        AutoMovieMotionHumanFrame.at(context, {
          target: input.target,
          seconds: seconds - (input.delay ?? 0),
        }),
        local,
      );
}

/*
 * The limbs a contact window beneath pins as a window opens: a foot or hand
 * of the limb, or its lower segments, bearing or planted then.
 */
function pins(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  from: number,
  duration: number,
): AutoMovieHumanLimb[] {
  const share: number = from / duration;
  return parts
      .flatMap(
        (
          part: IAutoMovieMotionHumanPreparedPart,
        ): readonly IAutoMovieMotionHumanPreparedContact[] => part.contacts,
      )
      .filter(
        (window: IAutoMovieMotionHumanPreparedContact): boolean =>
          window.kind !== "grip" &&
          window.kind !== "strike" &&
          window.from <= share &&
          share <= window.to,
      )
      .flatMap((window: IAutoMovieMotionHumanPreparedContact): AutoMovieHumanLimb[] => {
        const limb: AutoMovieHumanLimb | undefined = LIMBS[window.part];
        return limb === undefined ? [] : [limb];
      });
}

/*
 * The limb each pinned body part belongs to.
 */
const LIMBS: Readonly<
  Partial<Record<IAutoMovieMotionHumanPreparedContact["part"], AutoMovieHumanLimb>>
> = {
  leftFoot: "leftLeg",
  rightFoot: "rightLeg",
  leftLowerLeg: "leftLeg",
  rightLowerLeg: "rightLeg",
  leftHand: "leftArm",
  rightHand: "rightArm",
  leftLowerArm: "leftArm",
  rightLowerArm: "rightArm",
};

/*
 * A limb's goal as the body is entered, in the world: its end joint's place
 * and turn, and its middle joint's place as the bend.
 */
function goalAtEntry(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  side: AutoMovieHumanSide,
): IHumanLimbBeneathGoal & { bend: IAutoMovieVector3 } {
  const arm: boolean = limb.endsWith("Arm");
  const end: AutoMovieHumanoidBone = arm ? `${side}Hand` : `${side}Foot`;
  const middle: AutoMovieHumanoidBone = arm
    ? `${side}LowerArm`
    : `${side}LowerLeg`;
  const bones: IAutoMovieResolvedBones =
    poseBones(context.body, context.entry.pose);
  return {
    point: bones[AutoMovieEngineBoneIndex[end]]!.worldPosition,
    rotation: bones[AutoMovieEngineBoneIndex[end]]!.worldRotation,
    world: bones[AutoMovieEngineBoneIndex[end]]!.worldPosition,
    bend: bones[AutoMovieEngineBoneIndex[middle]]!.worldPosition,
  };
}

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
  if (weights.some((w: number): boolean => !(w >= 0 && w <= 1)))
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
