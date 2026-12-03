import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionWarp,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameSample,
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
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../compose/prepared/IHumanLimbKey";
import { placeHumanKeys } from "../compose/prepared/placeHumanKeys";
import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { prepareHumanRootTrack } from "../compose/prepared/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { prepareLayPreparedLimb } from "../perform/internal/prepareLayPreparedLimb";
import { prepareReadPosedLimb } from "../perform/internal/prepareReadPosedLimb";
import { prepareReadPreparedRotation } from "../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../perform/internal/prepareReadPreparedVector";
import { HUMAN_POSTURE_LIMBS } from "../posture/internal/HUMAN_POSTURE_LIMBS";
import { HumanHand } from "../posture/internal/HumanHand";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import {
  prepareAssembleHumanPosture,
} from "../posture/internal/prepareAssembleHumanPosture";
import { prepareFitHumanLimb } from "../posture/internal/prepareFitHumanLimb";
import { prepareHumanSeededKnots } from "../posture/internal/prepareHumanSeededKnots";
import { preparePoseBones } from "../posture/internal/preparePoseBones";
import type { IHumanFrameReader } from "./internal/IHumanFrameReader";
import type { IHumanLimbBeneath } from "./internal/IHumanLimbBeneath";
import { humanFrameScope } from "./internal/humanFrameScope";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";
import { prepareHumanLimbBeneath } from "./internal/prepareHumanLimbBeneath";
import { prepareHumanNaturalBend } from "./internal/prepareHumanNaturalBend";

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
 * 2024). Preparation reuses each key's sampled posture and accepted limb fit.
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
    const readBeneath: (t: number) => IAutoMovieMotionHumanPosture =
      prepareHumanBeneath(context, end);
    let recent:
      | { time: number; posture: IAutoMovieMotionHumanPosture }
      | undefined;
    function beneath(time: number): IAutoMovieMotionHumanPosture {
      if (recent?.time === time) return recent.posture;
      const posture: IAutoMovieMotionHumanPosture = readBeneath(time);
      recent = { time, posture };
      return posture;
    }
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
    const targetAtLanding: IAutoMovieRigidTransform = target(landTime);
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
        t >= landTime ? targetAtLanding : target(t),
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
    const pinned: (limb: AutoMovieHumanLimb) => boolean = preparePinned(
      context.beneath ?? [],
      start,
      end,
    );
    const held: readonly IHeldLimb[] = heldLimbs(context, start, end).filter(
      ({ limb }: IHeldLimb): boolean => !pinned(limb),
    );
    const body = context.body;
    const chains = held.map(({ limb }) => body.chains[limb]!.chain);
    const demand =
      held.length === 0
        ? undefined
        : body.poseResolution.prepareBones(
            chains.flatMap(({ lower, effector }) => [lower, effector]),
          );
    const assemble =
      demand === undefined ? undefined : prepareAssembleHumanPosture(body);
    const { times, payloads } = prepareHumanSeededKnots<ICarriedSample>({
      start,
      end,
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT,
      },
      requiredTimes: [
        landTime,
        ...placed.times(start),
        ...held.flatMap(({ start, end }) => [start, end]),
      ],
      evaluate(t) {
        const carried: ICarry = carry(t);
        const position: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          carried.root.position,
          carried.shift,
        );
        const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          carried.turn,
          carried.root.rotation,
        );
        const pose: IAutoMoviePose | undefined = assemble?.(beneath(t)).pose;
        return {
          values: [
            position.x,
            position.y,
            position.z,
            rotation.x,
            rotation.y,
            rotation.z,
            rotation.w,
          ],
          payload: {
            carry: carried,
            position,
            rotation,
            ...(pose === undefined
              ? {}
              : {
                  placed: {
                    pose: {
                      ...pose,
                      root: AutoMovieEngineTransform.of(position, rotation),
                    },
                    bones: demand!.map(pose),
                  },
                }),
          },
        };
      },
    });
    const keys: readonly ICarriedKey[] = times.map(
      (time: number, i: number): ICarriedKey => ({
        type: i === times.length - 1 ? "stop" : "pass",
        time,
        ...payloads[i]!,
      }),
    );
    const limbs: IAutoMovieMotionHumanPreparedLimb[] = held.map(
      (held: IHeldLimb, index: number): IAutoMovieMotionHumanPreparedLimb => {
        const inside: readonly ICarriedKey[] = keys.filter(
          ({ time }: ICarriedKey): boolean =>
            time >= held.start && time <= held.end,
        );
        const { lower, effector } = chains[index]!;
        return prepareHumanLimbTrack({
          start: Math.max(start, held.start),
          end: Math.min(end, held.end),
          body: context.body,
          limb: held.limb,
          keys: inside.map(
            (
              { type, time, carry, placed }: ICarriedKey,
              i: number,
            ): IHumanLimbKey => {
              const { pose, bones } = placed!;
              const joint: IAutoMovieResolvedBone =
                bones[AutoMovieEngineBoneIndex[effector]]!;
              const bend: IAutoMovieResolvedBone =
                bones[AutoMovieEngineBoneIndex[lower]]!;
              return {
                type: i === inside.length - 1 ? "stop" : type,
                time,
                goal: {
                  point: carriedPoint(carry, joint.worldPosition),
                  rotation: AutoMovieEngineQuaternion.multiply(
                    carry.turn,
                    joint.worldRotation,
                  ),
                  bend: carriedPoint(carry, bend.worldPosition),
                },
                pose,
              };
            },
          ),
          command: "AutoMovieMotionHumanWarp.root",
          ...(context.work === undefined ? {} : { work: context.work }),
        });
      },
    );
    return prepareHumanPart({
      tracks: [
        prepareHumanRootTrack({
          start,
          end,
          position: keys.map(
            ({
              type,
              time,
              position,
            }: ICarriedKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
              type,
              time,
              value: position,
            }),
          ),
          rotation: keys.map(
            ({
              type,
              time,
              rotation,
            }: ICarriedKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
              type,
              time,
              value: rotation,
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
   * the warp lands. A scale warp scales in world axes. The command starts
   * from the displayed limb beneath, including movement authored as joints.
   * The limb track keeps its underlying live input frame when present. It
   * aims for the authored hand or foot rotation within the joint ranges and
   * re-aims the wrist or ankle to put the contact point at its landing. The
   * displayed path is refined to the film position resolution between keys.
   * An arm's elbow takes its natural pole (Kim, Li, Milutinović and Rosen
   * 2012) and a leg's knee follows the ankle.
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
   *   outside [0, 1] (fix: give every translation weight in [0, 1]). `reach`
   *   (axis `target`) when re-aiming cannot place a key within its bound.
   *   `parameter` (axis `to`) when film refinement cannot resolve the path.
   *   A limb fit can also refuse an unreachable key on its own constraint.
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
    const input: IAutoMovieMotionHumanPreparedInput | undefined = beneath?.input;
    const readInput: IHumanFrameReader["sample"] | undefined =
      input === undefined
        ? undefined
        : prepareHumanFrame(context, input.target)().sample;
    const delay: number = input?.delay ?? 0;
    const { chain, parent } = body.chains[limb]!;
    const effectorIndex: number = AutoMovieEngineBoneIndex[chain.effector];
    const lowerIndex: number = AutoMovieEngineBoneIndex[chain.lower];
    const parentIndex: number = AutoMovieEngineBoneIndex[parent!];
    const under: (t: number) => IAutoMovieMotionHumanPosture =
      prepareHumanBeneath(context, end);
    const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
      prepareAssembleHumanPosture(body);
    const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
      chain.effector,
      chain.lower,
      parent!,
    ]);
    const samples: Map<number, IEffectorWarpSample> = new Map();
    function source(t: number): IEffectorWarpSample {
      const found: IEffectorWarpSample | undefined = samples.get(t);
      if (found !== undefined) return found;
      const posture: IAutoMovieMotionHumanPosture = under(t);
      const pose: IAutoMoviePose = assemble(posture).pose;
      const bones: IAutoMovieResolvedBones = posed(pose);
      const frame: IAutoMovieMotionFrameSample | undefined = readInput?.(
        t - delay,
      );
      const sample: IEffectorWarpSample = {
        posture,
        pose,
        bones,
        frame,
        point: pointOf(bones[effectorIndex]!),
      };
      samples.set(t, sample);
      return sample;
    }
    function pointOf(bone: IAutoMovieResolvedBone): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        bone.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, lever),
      );
    }
    function point(t: number): IAutoMovieVector3 {
      return source(t).point;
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
    const targetAtLanding: IAutoMovieRigidTransform = target(landTime);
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
    const turn: (t: number) => IAutoMovieQuaternion = prepareTurn(
      context,
      props.frame ?? "world",
      side,
      (t: number): IAutoMovieMotionHumanPosture => source(t).posture,
      landTime,
    );
    const displacement: ReturnType<
      typeof AutoMovieEngineMotionWarp.prepareDisplacement
    > = AutoMovieEngineMotionWarp.prepareDisplacement(translated);
    const share: (t: number) => number =
      AutoMovieEngineMotionWarp.prepareShare(start, landTime);
    // The world shift of the effector at a second from where it is then.
    function shift(t: number, now: IAutoMovieVector3): IAutoMovieVector3 {
      const aim: IAutoMovieRigidTransform =
        t >= landTime ? targetAtLanding : target(t);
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
    const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
      body,
      limb,
    );
    const readLimb: ReturnType<typeof prepareReadPosedLimb> =
      prepareReadPosedLimb(body, limb);
    const natural: (wrist: IAutoMovieVector3) => IAutoMovieVector3 | null =
      props.effector.type === "hand"
        ? prepareHumanNaturalBend(context, side)
        : (): null => null;
    const keys: Map<number, IHumanLimbKey> = new Map();
    function key(t: number): IHumanLimbKey {
      const found: IHumanLimbKey | undefined = keys.get(t);
      if (found !== undefined) return found;
      const { pose, bones, frame, point: now }: IEffectorWarpSample = source(t);
      const origin: IAutoMovieResolvedBone = bones[effectorIndex]!;
      const offset: IAutoMovieVector3 = shift(t, now);
      const desired: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        now,
        offset,
      );
      const relative: (
        world: IAutoMovieRigidTransform,
      ) => IAutoMovieRigidTransform = frame === undefined
        ? (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => world
        : AutoMovieEngineRigidTransform.prepareRelative(frame.transform);
      const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        origin.worldPosition,
        offset,
      );
      const moving: boolean = AutoMovieEngineVector3.length(offset) > FIT_TOLERANCE;
      const elbow: IAutoMovieVector3 = bones[lowerIndex]!.worldPosition;
      const bend: IAutoMovieVector3 = moving
        ? (natural(wrist) ?? AutoMovieEngineVector3.add(elbow, offset))
        : elbow;
      const goal: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion } = {
        point: wrist,
        bend,
        rotation: origin.worldRotation,
      };
      const closed: NonNullable<IHumanLimbKey["fitted"]> = moving
        ? followed(t, pose, goal, desired, relative)
        : unchanged(pose, bones[parentIndex]!, relative);
      const local: IAutoMovieRigidTransform = closed.wrist!;
      const measured: IHumanLimbKey = {
        type:
          t === end || ((context.beneath?.length ?? 0) === 0 && t === start)
            ? "stop"
            : "pass",
        time: t,
        pose,
        goal: {
          point: local.position,
          rotation: local.rotation,
          bend: frame === undefined
            ? bend
            : AutoMovieEngineRigidTransform.prepareLocalPoint(frame.transform)(
                bend,
              ),
        },
        fitted: closed,
        ...(frame === undefined ? {} : { frame: frame.transform }),
      };
      keys.set(t, measured);
      return measured;
    }

    function unchanged(
      pose: IAutoMoviePose,
      joint: IAutoMovieResolvedBone,
      relative: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
    ): NonNullable<IHumanLimbKey["fitted"]> {
      const placed: ReturnType<typeof readLimb> = readLimb(
        { position: joint.worldPosition, rotation: joint.worldRotation },
        pose,
      );
      return {
        swivel: (placed.swivel * 180) / Math.PI,
        twist: (placed.twist * 180) / Math.PI,
        wrist: relative(placed),
      };
    }

    // Re-aim the wrist when an admitted limb pose cannot take the authored
    // turn. Keep the landing precise and reserve half the film tolerance for
    // interpolation elsewhere.
    function followed(
      t: number,
      pose: IAutoMoviePose,
      goal: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion },
      desired: IAutoMovieVector3,
      relative: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
    ): NonNullable<IHumanLimbKey["fitted"]> {
      const tolerance: number = t === landTime
        ? FIT_TOLERANCE
        : AutoMovieEngineFilmTolerance.REFINEMENT / 2;
      let next: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion } =
        goal;
      let error: number = Infinity;
      for (let i: number = 0; i < FIT_ROUNDS; ++i) {
        context.work?.({
          kind: "fit",
          operation: "fitHumanLimb",
          command: "AutoMovieMotionHumanWarp.effector",
        });
        const fitted: IAutoMovieSeededChainFit = fit(pose, next, []);
        const closed: IAutoMovieResolvedBone = posed(
          fitted.pose,
        )[effectorIndex]!;
        const miss: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          desired,
          pointOf(closed),
        );
        error = AutoMovieEngineVector3.length(miss);
        if (fitted.seed === null) break;
        if (error <= tolerance)
          return {
            ...fitted.seed,
            wrist: relative({
              position: closed.worldPosition,
              rotation: closed.worldRotation,
            }),
          };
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
        reason: `the ${props.effector.type} cannot follow its warped path at ${t} s: it misses by ${error} m`,
        fix: "warp to a target the limb can reach with its hand or foot turned as authored",
      });
    }

    let placed: IAutoMovieMotionHumanPreparedLimb | undefined;
    placeHumanKeys({
      times: [...new Set([start, landTime, end, ...(beneath?.track?.position.times ?? [])])]
        .filter((t: number): boolean => start <= t && t <= end)
        .sort((a: number, b: number): number => a - b),
      error(times: readonly number[]): (t: number) => number {
        placed = prepareHumanLimbTrack({
          start,
          end,
          body,
          limb,
          ...(input === undefined ? {} : { input: input.name }),
          keys: times.map(key),
          command: "AutoMovieMotionHumanWarp.effector",
          ...(context.work === undefined ? {} : { work: context.work }),
        });
        const lay: ReturnType<typeof prepareLayPreparedLimb> =
          prepareLayPreparedLimb(body, input === undefined ? placed : { ...placed, source: 0 });
        return (t: number): number => {
          const { posture, frame, point: now }: IEffectorWarpSample = source(t);
          const desired: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            now,
            shift(t, now),
          );
          const read: IAutoMovieMotionHumanPosture = lay(
            t,
            frame === undefined ? [] : [frame],
            posture,
          );
          const displayed: IAutoMovieVector3 = pointOf(
            posed(assemble(read).pose)[effectorIndex]!,
          );
          return AutoMovieEngineVector3.distance(desired, displayed) /
            AutoMovieEngineFilmTolerance.REFINEMENT;
        };
      },
    });
    return prepareHumanPart({
      tracks: [placed!],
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

/* The root and, when a limb rides it, the frames it stood on before moving. */
interface ICarriedSample {
  carry: ICarry;
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  placed?: { pose: IAutoMoviePose; bones: IAutoMovieResolvedBones };
}

/* A key of the carried body. */
interface ICarriedKey extends ICarriedSample {
  type: "stop" | "pass";
  time: number;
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

/* The authored body and input frame at one second of the warp. */
interface IEffectorWarpSample {
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
  frame: IAutoMovieMotionFrameSample | undefined;
  point: IAutoMovieVector3;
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
        track.end <= start || track.start >= end
          ? []
          : track.type === "limb" &&
              track.input === undefined &&
              track.on === undefined
            ? [
                {
                  limb: track.limb,
                  start: track.start,
                  end: track.end,
                },
              ]
            : track.type === "posture"
              ? postureLimbs(track, start, end)
              : [],
      ),
  );
}

/*
 * The limbs a posture beneath holds in the world past a window's start.
 */
function postureLimbs(
  track: IAutoMovieMotionHumanPreparedPosture,
  start: number,
  end: number,
): IHeldLimb[] {
  const goals: IAutoMovieMotionHumanPosture["limbs"] = track.read(
    Math.max(start, track.start),
  ).limbs;
  return HUMAN_POSTURE_LIMBS.filter(
    (limb: AutoMovieHumanLimb): boolean =>
      track.channels.includes(limb) &&
      goals[limb] !== undefined &&
      goals[limb].on === undefined,
  ).map((limb: AutoMovieHumanLimb): IHeldLimb => ({
    limb,
    start: track.start,
    end: Math.min(end, track.end),
  }));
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
