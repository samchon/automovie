import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionWarp,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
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
import { prepareAssembleHumanPosture } from "../posture/internal/assembleHumanPosture";
import { prepareFitHumanLimb } from "../posture/internal/fitHumanLimb";
import { prepareFrameHumanBone } from "../compose/prepared/frameHumanBone";
import { preparePlaceHumanBeneath } from "../compose/prepared/placeHumanBeneath";
import { HUMAN_POSTURE_LIMBS } from "../posture/internal/HUMAN_POSTURE_LIMBS";
import { humanFrameScope } from "./internal/humanFrameScope";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import { prepareReadPreparedRotation } from "../perform/internal/readPreparedRotation";
import { prepareReadPreparedVector } from "../perform/internal/readPreparedVector";
import { HumanHand } from "../posture/internal/HumanHand";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { preparePoseBones } from "../posture/internal/preparePoseBones";
import { prepareHumanAdaptiveKnots } from "../posture/internal/prepareHumanAdaptiveKnots";
import type { IHumanLimbBeneath } from "./internal/IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "./internal/IHumanLimbBeneathGoal";
import { prepareHumanLimbBeneath } from "./internal/humanLimbBeneath";
import { prepareHumanNaturalBend } from "./internal/humanNaturalBend";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";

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
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `time`) when the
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
    const start: number = props.phases.time(props.start);
    const landTime: number = window(props.phases.time(props.time), start);
    const end: number = props.phases.end;
    const mask: IAutoMovieMotionWarp.IMask | undefined = admitted(props.mask);
    const mode: IAutoMovieMotionWarp.Mode = props.mode ?? "displace";
    const rate: number = mask?.rotationRate ?? 1;
    const beneath: (t: number) => IAutoMovieMotionHumanPosture =
      prepareHumanBeneath(context);
    const placed: IRootReader = prepareRootAt(context, end, beneath);
    function path(t: number): IAutoMovieVector3 {
      return placed.at(t).position;
    }
    const landed: IAutoMovieRigidTransform = placed.at(landTime);
    const landing: IAutoMovieRigidTransform =
      props.point === undefined
        ? landed
        : prepareHumanFrame(context, props.point)(beneath).at(landTime);
    const pivoted: IAutoMovieVector3 | undefined =
      props.point === undefined ? undefined : landed.position;
    const opening: IAutoMovieVector3 = path(start);
    const skew: ((t: number) => number) | undefined =
      mode === "skew"
        ? AutoMovieEngineMotionWarp.prepareSkew(path, start, landTime, STEP)
        : undefined;
    const target: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
      context,
      props.target,
    )(beneath).at;
    const displacement: ReturnType<
      typeof AutoMovieEngineMotionWarp.prepareDisplacement
    > = AutoMovieEngineMotionWarp.prepareDisplacement(mask, pivoted);
    const turning: (t: number) => number =
      AutoMovieEngineMotionWarp.prepareTurn(start, landTime, rate);
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const moved: IMovedReader = prepareMoved({
      mode,
      opening,
      landing: landed.position,
      skew,
      start,
      end: landTime,
    });
    // The root's turn and shift at a second: the displacement to the target
    // as it is read there, brought in by the mode's share.
    function carry(t: number): ICarry {
      const warp: IAutoMovieMotionWarp.IDisplacement = displacement(
        landing,
        target(Math.min(t, landTime)),
      );
      const root: IAutoMovieRigidTransform = placed.at(t);
      return {
        root,
        turn: about(warp.yaw * turning(t)),
        shift: AutoMovieEngineVector3.subtract(
          moved(root.position, warp.translation, t),
          root.position,
        ),
      };
    }
    const times: readonly number[] = knotted(
      start,
      end,
      [landTime, ...placed.times(start)],
      (t: number): readonly number[] => {
        const carried: ICarry = carry(t);
        const position: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          carried.root.position,
          carried.shift,
        );
        const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          carried.turn,
          carried.root.rotation,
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
    const keys: readonly ICarriedKey[] = times.map(
      (time: number, i: number): ICarriedKey => ({
        type: i === times.length - 1 ? "stop" : "pass",
        time,
        carry: carry(time),
      }),
    );
    const pinned: (limb: AutoMovieHumanLimb) => boolean = preparePinned(
      context.beneath ?? [],
      start,
      end,
    );
    const limbs: IAutoMovieMotionHumanPreparedLimb[] = heldLimbs(
      context,
      start,
      end,
    )
      .filter(
        ({ limb }: IHeldLimb): boolean => !pinned(limb),
      )
      .map((held: IHeldLimb): IAutoMovieMotionHumanPreparedLimb => {
        const inside: readonly ICarriedKey[] = keys.filter(
          ({ time }: ICarriedKey): boolean =>
            time >= held.start && time <= held.end,
        );
        const side: AutoMovieHumanSide =
          held.limb === "leftArm" || held.limb === "leftLeg" ? "left" : "right";
        // An arm's elbow bends on its natural pole to the carried wrist; a
        // leg's knee, and an elbow without a pole, as the body is entered,
        // carried with it.
        const natural: (wrist: IAutoMovieVector3) => IAutoMovieVector3 | null =
          held.limb === "leftArm" || held.limb === "rightArm"
            ? prepareHumanNaturalBend(context, side)
            : (): null => null;
        const carried: readonly ICarriedLimb[] = inside.map(
          ({ type, time, carry }: ICarriedKey, i: number): ICarriedLimb => {
            const goal: IAutoMovieRigidTransform = held.read(time);
            const point: IAutoMovieVector3 = carriedPoint(carry, goal.position);
            return {
              type: i === inside.length - 1 ? "stop" : type,
              time,
              carry,
              point,
              rotation: AutoMovieEngineQuaternion.multiply(
                carry.turn,
                goal.rotation,
              ),
              bend: natural(point),
            };
          },
        );
        const entered: IAutoMovieVector3 | null = carried.some(
          ({ bend }: ICarriedLimb): boolean => bend === null,
        )
          ? goalAtEntry(context, held.limb, side).bend
          : null;
        return prepareHumanLimbTrack({
          start: Math.max(start, held.start),
          end: Math.min(end, held.end),
          body: context.body,
          limb: held.limb,
          keys: carried.map(
            ({
              type,
              time,
              carry,
              point,
              rotation,
              bend,
            }: ICarriedLimb): IHumanLimbKey => ({
              type,
              time,
              goal: {
                point,
                rotation,
                bend: bend ?? carriedPoint(carry, entered!),
              },
              pose: context.entry.pose,
            }),
          ),
          command: "AutoMovieMotionHumanWarp.root",
          ...(context.work === undefined ? {} : { work: context.work }),
        });
      });
    return prepareHumanPart({
      tracks: [
        prepareHumanRootTrack({
          start,
          end,
          position: keys.map(
            ({
              type,
              time,
              carry,
            }: ICarriedKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
              type,
              time,
              value: AutoMovieEngineVector3.add(
                carry.root.position,
                carry.shift,
              ),
            }),
          ),
          rotation: keys.map(
            ({
              type,
              time,
              carry,
            }: ICarriedKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
              type,
              time,
              value: AutoMovieEngineQuaternion.multiply(
                carry.turn,
                carry.root.rotation,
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
   * the target's axes, turns with the chosen frame (`world`, the root's, or
   * the shoulder girdle's on the effector's side) from where the frame is as
   * the warp lands; a scale warp scales in world axes. Only the effector's position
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
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `time`) when the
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
    const start: number = props.phases.time(props.start);
    const landTime: number = window(props.phases.time(props.time), start);
    const end: number = props.phases.end;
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
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const side: AutoMovieHumanSide = props.effector.side;
    const limb: AutoMovieHumanLimb =
      props.effector.type === "foot"
        ? side === "left"
          ? "leftLeg"
          : "rightLeg"
        : side === "left"
          ? "leftArm"
          : "rightArm";
    // The effector's point from the wrist or ankle, in the hand's or foot's
    // own frame.
    const lever: IAutoMovieVector3 =
      props.effector.type === "foot"
        ? context.body.surfaces.sockets[
            `${props.effector.point ?? "sole"}${side === "left" ? "Left" : "Right"}`
          ].point
        : HumanHand.prepareOffset(
            context.body,
            side,
            props.effector.surface ?? "palm",
          )().point;
    const beneath: IHumanLimbBeneath | undefined = prepareHumanLimbBeneath(
      context,
      limb,
    )(landTime);
    const entry: IHumanLimbBeneathGoal & { bend: IAutoMovieVector3 } =
      goalAtEntry(context, limb, side);
    const authored: (t: number) => IHumanLimbBeneathGoal =
      beneath?.goal ?? ((): IHumanLimbBeneathGoal => entry);
    // The effector's place on a goal the limb holds.
    function pointOf(goal: IHumanLimbBeneathGoal): IAutoMovieVector3 {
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
    function point(t: number): IAutoMovieVector3 {
      return pointOf(authored(t));
    }
    const landing: IAutoMovieVector3 = point(landTime);
    const opening: IAutoMovieVector3 = point(start);
    const skew: ((t: number) => number) | undefined =
      mode === "skew"
        ? AutoMovieEngineMotionWarp.prepareSkew(point, start, landTime, STEP)
        : undefined;
    const target: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
      context,
      props.target,
    )().at;
    const translated: IAutoMovieMotionWarp.IMask = {
      translation: mask?.translation,
      rotation: 0,
    };
    const moved: IMovedReader = prepareMoved({
      mode,
      opening,
      landing,
      skew: undefined,
      start,
      end: landTime,
    });
    const under: (t: number) => IAutoMovieMotionHumanPosture =
      prepareHumanBeneath(context);
    const turn: (t: number) => IAutoMovieQuaternion = prepareTurn(
      context,
      props.frame ?? "world",
      side,
      under,
      landTime,
    );
    const displacement: ReturnType<
      typeof AutoMovieEngineMotionWarp.prepareDisplacement
    > = AutoMovieEngineMotionWarp.prepareDisplacement(translated);
    const share: (t: number) => number =
      AutoMovieEngineMotionWarp.prepareShare(start, landTime);
    // The world shift of the effector at a second from where it is then.
    function shift(t: number, now: IAutoMovieVector3): IAutoMovieVector3 {
      const aim: IAutoMovieRigidTransform = target(Math.min(t, landTime));
      const whole: IAutoMovieVector3 = displacement(
        { position: landing, rotation: aim.rotation },
        aim,
      ).translation;
      return mode !== "scale"
        ? AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(turn(t), whole),
            skew?.(t) ?? share(t),
          )
        : AutoMovieEngineVector3.subtract(moved(now, whole, t), now);
    }
    const effectorIndex: number =
      AutoMovieEngineBoneIndex[body.chains[limb]!.chain.effector];
    const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
      prepareAssembleHumanPosture(body);
    const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
      body,
      limb,
    );
    const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
    // A key's goal moved by what the effector still misses where the limb's fit
    // gives way on the hand's or foot's rotation, on the body beneath it.
    function followed(
      t: number,
      now: IAutoMovieVector3,
      moved: IAutoMovieVector3,
      goal: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion },
    ): IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion } {
      if (AutoMovieEngineVector3.length(moved) <= FIT_TOLERANCE) return goal;
      const desired: IAutoMovieVector3 = AutoMovieEngineVector3.add(now, moved);
      const pose: IAutoMoviePose = assemble(under(t)).pose;
      let next: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion } =
        goal;
      let miss: IAutoMovieVector3 = moved;
      for (let i: number = 0; i < FIT_ROUNDS; ++i) {
        const end: IAutoMovieResolvedBone = posed(
          fit(pose, next, []).pose,
        )[effectorIndex]!;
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
        reason: `the ${props.effector.type} cannot follow its warped path at ${t} s: it misses by ${AutoMovieEngineVector3.length(miss)} m`,
        fix: "warp to a target the limb can reach with its hand or foot turned as authored",
      });
    }
    const times: readonly number[] = knotted(
      start,
      end,
      [landTime, ...(beneath?.track?.position.times ?? [])],
      (t: number): readonly number[] => {
        const now: IAutoMovieVector3 = point(t);
        const warped: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          now,
          shift(t, now),
        );
        return [warped.x, warped.y, warped.z];
      },
    );
    const input: IAutoMovieMotionHumanPreparedInput | undefined =
      beneath?.input;
    const natural: (wrist: IAutoMovieVector3) => IAutoMovieVector3 | null =
      props.effector.type === "hand"
        ? prepareHumanNaturalBend(context, side)
        : (): null => null;
    return prepareHumanPart({
      tracks: [
        prepareHumanLimbTrack({
          start,
          end,
          body,
          limb,
          ...(input === undefined ? {} : { input: input.name }),
          keys: times.map(
            (time: number, i: number): IHumanLimbKey => {
              const goal: IHumanLimbBeneathGoal = authored(time);
              const now: IAutoMovieVector3 = pointOf(goal);
              const moved: IAutoMovieVector3 = shift(time, now);
              const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
                goal.world,
                moved,
              );
              const bend: IAutoMovieVector3 =
                natural(wrist) ?? AutoMovieEngineVector3.add(entry.bend, moved);
              const world: IAutoMovieHumanLimbGoal & {
                rotation: IAutoMovieQuaternion;
              } = followed(time, now, moved, {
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
              const local:
                | ((world: IAutoMovieVector3) => IAutoMovieVector3)
                | undefined =
                goal.frame === undefined
                  ? undefined
                  : AutoMovieEngineRigidTransform.prepareLocalPoint(goal.frame);
              return {
                type:
                  i === times.length - 1 ||
                  (beneath === undefined && time === start)
                    ? "stop"
                    : "pass",
                time,
                goal: {
                  point: local === undefined ? world.point : local(world.point),
                  rotation: goal.rotation,
                  bend: local === undefined ? world.bend : local(world.bend),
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
 * How far a frame's axes have turned from where they were as the warp lands, on
 * the posture beneath: none for the world's, the root's, or the shoulder
 * girdle's on the effector's side.
 */
function prepareTurn(
  context: IAutoMovieMotionHumanActionContext,
  frame: "world" | "root" | "shoulder",
  side: AutoMovieHumanSide,
  posture: (t: number) => IAutoMovieMotionHumanPosture,
  time: number,
): (t: number) => IAutoMovieQuaternion {
  if (frame === "world") {
    const still: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    return (): IAutoMovieQuaternion => still;
  }
  const placed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform =
    frame === "root"
      ? humanFrameScope.root
      : humanFrameScope.prepareLink(
          context.body,
          side === "left" ? "leftShoulder" : "rightShoulder",
        );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    placed(posture(time)).rotation,
  );
  return (t: number): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.multiply(placed(posture(t)).rotation, inverse);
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
 * The body carried at a second: its root's frame, the turn about world +Y
 * through it, and the shift after the turn.
 */
interface ICarry {
  root: IAutoMovieRigidTransform;
  turn: IAutoMovieQuaternion;
  shift: IAutoMovieVector3;
}

/* A key of the carried body. */
interface ICarriedKey {
  type: "stop" | "pass";
  time: number;
  carry: ICarry;
}

/*
 * A key of a carried limb: its wrist or ankle in the world, and the natural
 * pole's bend hint where there is one.
 */
interface ICarriedLimb {
  type: "stop" | "pass";
  time: number;
  carry: ICarry;
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  bend: IAutoMovieVector3 | null;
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
      carry.root.position,
      AutoMovieEngineQuaternion.rotateVector(
        carry.turn,
        AutoMovieEngineVector3.subtract(point, carry.root.position),
      ),
    ),
    carry.shift,
  );
}

/*
 * The knot times of a warped path over a window: its ends and the
 * required times, and the knots AutoKnots adds where the keyed curve would
 * stray from the path by more than a film refinement (Vitenti, de Simoni,
 * Penna-Lima and Barroso 2024).
 */
function knotted(
  start: number,
  end: number,
  required: readonly number[],
  evaluate: (t: number) => readonly number[],
): readonly number[] {
  return prepareHumanAdaptiveKnots({
    start,
    end,
    evaluate,
    tolerance: {
      kind: "absolute",
      absolute: AutoMovieEngineFilmTolerance.REFINEMENT,
    },
    requiredTimes: required.filter(
      (time: number): boolean => time > start && time < end,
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
  start: number;

  /* Its last second. */
  end: number;

  /* The wrist's or ankle's frame at a second. */
  read: (t: number) => IAutoMovieRigidTransform;
}

/*
 * The limbs the parts beneath hold in the world past a window's start: by a
 * limb track that rides no input, or by a posture's goal that rides no bone.
 */
function heldLimbs(
  context: IAutoMovieMotionHumanActionContext,
  start: number,
  end: number,
): IHeldLimb[] {
  return (context.beneath ?? []).flatMap(
    ({ tracks }: IAutoMovieMotionHumanPreparedPart): IHeldLimb[] =>
      tracks.flatMap((track: IAutoMovieMotionHumanPreparedTrack): IHeldLimb[] =>
        track.end <= start
          ? []
          : track.type === "limb" && track.input === undefined
            ? [
                {
                  limb: track.limb,
                  start: track.start,
                  end: track.end,
                  read: prepareHeldRead(track),
                },
              ]
            : track.type === "posture"
              ? postureLimbs(context, track, start, end)
              : [],
      ),
  );
}

/*
 * A limb track's wrist or ankle frame by the second.
 */
function prepareHeldRead(
  track: IAutoMovieMotionHumanPreparedLimb,
): (t: number) => IAutoMovieRigidTransform {
  const position: (t: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(track.position);
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  return (t: number): IAutoMovieRigidTransform => ({
    position: position(t),
    rotation: rotation(t),
  });
}

/*
 * The limbs a posture beneath holds in the world past a window's start, each
 * where the parts beneath place its end.
 */
function postureLimbs(
  context: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedPosture,
  start: number,
  end: number,
): IHeldLimb[] {
  const goals: IAutoMovieMotionHumanPosture["limbs"] = track.read(
    Math.max(start, track.start),
  ).limbs;
  const place: ReturnType<typeof preparePlaceHumanBeneath> =
    preparePlaceHumanBeneath(context);
  return HUMAN_POSTURE_LIMBS.filter(
    (limb: AutoMovieHumanLimb): boolean =>
      track.channels.includes(limb) &&
      goals[limb] !== undefined &&
      goals[limb].on === undefined,
  ).map((limb: AutoMovieHumanLimb): IHeldLimb => {
    const effector: AutoMovieHumanoidBone =
      context.body.chains[limb]!.chain.effector;
    const frame: ReturnType<typeof prepareFrameHumanBone> =
      prepareFrameHumanBone(context.body, effector);
    return {
      limb,
      start: track.start,
      end: Math.min(end, track.end),
      read: (t: number): IAutoMovieRigidTransform => frame(place(t)),
    };
  });
}

/* The root's world frame by the second. */
interface IRootReader {
  at: (t: number) => IAutoMovieRigidTransform;

  /* The seconds of the keys the root track of a second places the body by. */
  times: (t: number) => readonly number[];
}

/* A track that places the body over a window. */
interface IRootTrack {
  track:
    | IAutoMovieMotionHumanPreparedRoot
    | IAutoMovieMotionHumanPreparedPosture;

  /* The root's world frame the track places. */
  read: (t: number) => IAutoMovieRigidTransform;
}

/*
 * The root's world frame: the last track the parts beneath place the body by at
 * the second, a root's, read in its input's frame, or a posture's; the body as
 * it is entered where no part places it then. The action's `end` is read by the
 * track that lasts until it.
 */
function prepareRootAt(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
  beneath: (t: number) => IAutoMovieMotionHumanPosture,
): IRootReader {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const inputs: readonly IAutoMovieMotionHumanPreparedInput[] = parts.flatMap(
    (
      part: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionHumanPreparedInput[] => part.inputs,
  );
  const entered: IAutoMovieRigidTransform = {
    position: context.entry.posture.root,
    rotation: humanPostureHeading(context.entry.posture),
  };
  const tracks: readonly IRootTrack[] = parts
    .flatMap(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): readonly IAutoMovieMotionHumanPreparedTrack[] => part.tracks,
    )
    .flatMap((track: IAutoMovieMotionHumanPreparedTrack): IRootTrack[] => {
      if (track.type === "posture")
        return track.channels.includes("root")
          ? [
              {
                track,
                read: (t: number): IAutoMovieRigidTransform =>
                  humanFrameScope.root(beneath(t)),
              },
            ]
          : [];
      if (track.type !== "root") return [];
      const input: IAutoMovieMotionHumanPreparedInput | undefined =
        track.input === undefined
          ? undefined
          : inputs.find(
              (input: IAutoMovieMotionHumanPreparedInput): boolean =>
                input.name === track.input,
            );
      const root: IAutoMovieMotionHumanPreparedRoot = track;
      const position: (t: number) => IAutoMovieVector3 =
        prepareReadPreparedVector(root.position);
      const rotation: (t: number) => IAutoMovieQuaternion =
        prepareReadPreparedRotation(root.rotation);
      function local(t: number): IAutoMovieRigidTransform {
        return { position: position(t), rotation: rotation(t) };
      }
      if (input === undefined) return [{ track, read: local }];
      const frame: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
        context,
        input.target,
      )().at;
      const delay: number = input.delay ?? 0;
      return [
        {
          track,
          read: (t: number): IAutoMovieRigidTransform =>
            AutoMovieEngineRigidTransform.prepareCompose(frame(t - delay))(
              local(t),
            ),
        },
      ];
    });
  // The track that places the body at the action's last instant.
  const closing: IRootTrack | undefined = tracks.reduce(
    (held: IRootTrack | undefined, next: IRootTrack): IRootTrack | undefined =>
      next.track.end >= end ? next : held,
    undefined,
  );
  function last(t: number): IRootTrack | undefined {
    return t >= end
      ? closing
      : tracks.reduce(
          (
            held: IRootTrack | undefined,
            next: IRootTrack,
          ): IRootTrack | undefined =>
            next.track.start <= t && t < next.track.end ? next : held,
          undefined,
        );
  }
  return {
    at: (t: number): IAutoMovieRigidTransform => last(t)?.read(t) ?? entered,
    times: (t: number): readonly number[] => {
      const track: IRootTrack["track"] | undefined = last(t)?.track;
      return track?.type === "root" ? track.position.times : [];
    },
  };
}

/*
 * Prepare the contact windows beneath that bear or are planted as a window
 * opens. Returns whether one pins a limb: its foot or hand, or its lower
 * segment.
 */
function preparePinned(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  start: number,
  duration: number,
): (limb: AutoMovieHumanLimb) => boolean {
  const ratio: number = start / duration;
  const held: readonly IAutoMovieMotionHumanPreparedContact[] = parts.flatMap(
    (
      part: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionHumanPreparedContact[] =>
      part.contacts.filter(
        (window: IAutoMovieMotionHumanPreparedContact): boolean =>
          window.kind !== "grip" &&
          window.kind !== "strike" &&
          window.start <= ratio &&
          ratio < window.end,
      ),
  );
  return (limb: AutoMovieHumanLimb): boolean => {
    const arm: boolean = limb === "leftArm" || limb === "rightArm";
    const left: boolean = limb === "leftArm" || limb === "leftLeg";
    const end: IAutoMovieMotionHumanPreparedContact["part"] = arm
      ? left
        ? "leftHand"
        : "rightHand"
      : left
        ? "leftFoot"
        : "rightFoot";
    const lower: IAutoMovieMotionHumanPreparedContact["part"] = arm
      ? left
        ? "leftLowerArm"
        : "rightLowerArm"
      : left
        ? "leftLowerLeg"
        : "rightLowerLeg";
    return held.some(
      ({ part }: IAutoMovieMotionHumanPreparedContact): boolean =>
        part === end || part === lower,
    );
  };
}

/*
 * A limb's goal as the body is entered, in the world: its end joint's place
 * and turn, and its middle joint's place as the bend.
 */
function goalAtEntry(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  side: AutoMovieHumanSide,
): IHumanLimbBeneathGoal & { bend: IAutoMovieVector3 } {
  const arm: boolean = limb === "leftArm" || limb === "rightArm";
  const left: boolean = side === "left";
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(
    context.entry.pose,
  );
  const end: IAutoMovieResolvedBone =
    bones[
      arm
        ? left
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
        : left
          ? AutoMovieEngineBoneIndex.leftFoot
          : AutoMovieEngineBoneIndex.rightFoot
    ]!;
  const middle: IAutoMovieResolvedBone =
    bones[
      arm
        ? left
          ? AutoMovieEngineBoneIndex.leftLowerArm
          : AutoMovieEngineBoneIndex.rightLowerArm
        : left
          ? AutoMovieEngineBoneIndex.leftLowerLeg
          : AutoMovieEngineBoneIndex.rightLowerLeg
    ]!;
  return {
    point: end.worldPosition,
    rotation: end.worldRotation,
    world: end.worldPosition,
    bend: middle.worldPosition,
  };
}

/*
 * A landing instant after its opening one, refused otherwise.
 */
function window(time: number, start: number): number {
  if (time <= start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "time",
      value: time,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: "a warp lands after its window opens",
      fix: "name a landing instant after the opening instant",
    });
  return time;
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
 * A warp a point takes: the mode, the path's points at the window's opening
 * and landing, the path share when skewed, and the window's seconds.
 */
interface IMoved {
  mode: IAutoMovieMotionWarp.Mode;
  opening: IAutoMovieVector3;
  landing: IAutoMovieVector3;
  skew: ((t: number) => number) | undefined;
  start: number;
  end: number;
}

/* The authored point at a second and the whole translation, warped. */
type IMovedReader = (
  now: IAutoMovieVector3,
  translation: IAutoMovieVector3,
  t: number,
) => IAutoMovieVector3;

/*
 * A point of the authored path warped by a mode at a second: moved by the
 * path share (`skew`) or the time share of the translation, or, inside a
 * scale warp's window, its travel from the opening point scaled per axis with
 * the residual moved by the time share; from the landing instant on, moved by
 * the whole translation.
 */
function prepareMoved(props: IMoved): IMovedReader {
  const { mode, opening, landing, skew, start, end } = props;
  const share: (t: number) => number = AutoMovieEngineMotionWarp.prepareShare(
    start,
    end,
  );
  if (skew !== undefined)
    return (
      now: IAutoMovieVector3,
      translation: IAutoMovieVector3,
      t: number,
    ): IAutoMovieVector3 =>
      AutoMovieEngineMotionWarp.prepareApply({ translation, yaw: 0 })(
        now,
        skew(t),
      );
  if (mode !== "scale")
    return (
      now: IAutoMovieVector3,
      translation: IAutoMovieVector3,
      t: number,
    ): IAutoMovieVector3 =>
      AutoMovieEngineMotionWarp.prepareApply({ translation, yaw: 0 })(
        now,
        share(t),
      );
  return (
    now: IAutoMovieVector3,
    translation: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 => {
    if (t >= end)
      return AutoMovieEngineMotionWarp.prepareApply({ translation, yaw: 0 })(
        now,
        share(t),
      );
    if (t <= start) return now;
    const scale: IAutoMovieMotionWarp.IScale = AutoMovieEngineMotionWarp.scale(
      opening,
      landing,
      AutoMovieEngineVector3.add(landing, translation),
    );
    return AutoMovieEngineVector3.add(
      {
        x: opening.x + scale.factors.x * (now.x - opening.x),
        y: opening.y + scale.factors.y * (now.y - opening.y),
        z: opening.z + scale.factors.z * (now.z - opening.z),
      },
      AutoMovieEngineVector3.scale(scale.rest, share(t)),
    );
  };
}
