import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../carrier/internal/HumanSupportFrame";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../internal/pool-transitions/prepareLiveHumanLegGoal";
import type { IHumanLimbKey } from "../internal/prepared-tracks/IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "../internal/prepared-tracks/IHumanLimbTrackKeys";
import { prepareHumanJointTrack } from "../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { personContactSupport } from "../internal/law/personContactSupport";
import { prepareLayPreparedLimb } from "../internal/prepared-track-sampling/prepareLayPreparedLimb";
import { preparePlacePreparedBone } from "../internal/prepared-track-sampling/preparePlacePreparedBone";
import { HUMAN_FOOT_ROTATION_PITCH } from "../internal/foot-support/HUMAN_FOOT_ROTATION_PITCH";
import { HumanFootRotation } from "../internal/foot-support/HumanFootRotation";
import { humanFootHeadingPitch } from "../internal/foot-support/humanFootHeadingPitch";
import { humanFootRoll } from "../internal/foot-support/humanFootRoll";
import { humanPostureHeading } from "../internal/body-kinematics/humanPostureHeading";
import {
  prepareAssembleHumanPosture,
} from "../internal/body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanFootOffset } from "../internal/jump/prepareHumanFootOffset";
import { prepareHumanFootSockets } from "../internal/foot-support/prepareHumanFootSockets";
import { preparePoseBones } from "../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../internal/body-kinematics/prepareResolveHumanPosture";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLimits } from "./AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { humanInfluenceKeys } from "../internal/motion-influence/humanInfluenceKeys";
import { prepareHumanBeneath } from "../internal/reference-frames/prepareHumanBeneath";
import { prepareHumanFootPedal } from "../internal/prepared-tracks/prepareHumanFootPedal";

/**
 * Places a foot: planted on a surface bearing on a point, rocked about its
 * ball or heel (the forefoot and heel rockers, Perry and Burnfield), or turned
 * about the vertical through its ball or heel. Each is a leg track whose foot
 * the leg closes on after the trunk's tracks, so a lean, a look or a balance
 * shift never drags it.
 *
 * Use Foot for a foot that holds or turns in place while the rest of the body
 * acts. To move the feet somewhere, use `AutoMovieMotionHumanStep` or
 * `AutoMovieMotionHumanBase.travel`, which plant their own feet.
 */
export namespace AutoMovieMotionHumanFoot {
  /**
   * Prepare a repeated floor pattern at the displayed entry foot positions.
   *
   * Each footprint retains its foot's entry rotation. Its translation is in
   * the body's heading, in shoulder widths, and its clearance scales with
   * stature. The returned targets are fixed at preparation.
   */
  export function pattern<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPattern<Instant>,
  ): Pick<IAutoMovieMotionHumanBase.IFootwork<Instant>, "steps" | "lift"> {
    const width: number = 2 * context.body.measure.shoulderHalfWidth;
    const across: number = props.lead === "right" ? width : -width;
    const follow: AutoMovieHumanSide = props.lead === "right"
      ? "left"
      : "right";
    const heading: IAutoMovieQuaternion = humanPostureHeading({
      yaw: context.entry.posture.yaw,
      pitch: 0,
      roll: 0,
    });
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      heading,
    );
    const used: readonly IAutoMovieMotionHumanFoot.IPatternStep[] = props.pattern.slice(
      0,
      props.windows.length,
    );
    const leading: IFootPatternFrame | undefined = used.some(([lead]) => lead)
      ? footprintFrame(context, props.lead, heading, inverse)
      : undefined;
    const following: IFootPatternFrame | undefined = used.some(
      ([lead]) => !lead,
    )
      ? footprintFrame(context, follow, heading, inverse)
      : undefined;
    const cycle: readonly IFootPatternStep[] = used.map(
      ([lead, lateral, forward]): IFootPatternStep => {
        const frame: IFootPatternFrame = (lead ? leading : following)!;
        return {
          side: lead ? props.lead : follow,
          target: {
            type: "offset",
            of: frame.target,
            transform: {
              position: { x: lateral * across, y: 0, z: forward * width },
              rotation: frame.relativeRotation,
            },
          },
        };
      },
    );
    const steps: IAutoMovieMotionHumanBase.IFootfall<Instant>[] = props.windows.map(
      (window: IAutoMovieMotionHumanFoot.IPatternWindow<Instant>, index: number): IAutoMovieMotionHumanBase.IFootfall<Instant> => ({
        ...window,
        ...cycle[index % cycle.length]!,
      }),
    );
    return { steps, lift: props.clearance * context.body.measure.stature };
  }

  /** Keep a support at the displayed entry sole or ball with a vertical normal. */
  export function entryContact<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    side: AutoMovieHumanSide,
    point?: "ball",
  ): IAutoMovieMotionHumanBase.ISupportContact<Instant> {
    return {
      effector: {
        type: "foot",
        side,
        ...(point === undefined ? {} : { point }),
      },
      target: {
        type: "world",
        transform: {
          position: entryFootPoint(context, side, point ?? "sole"),
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    };
  }

  /** Measure the seconds for a positive whole `count` at `rate` beats per second. */
  export function bounceDuration({
    count,
    rate,
  }: { count: number; rate: number }): number {
    const beats: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      count,
    );
    const duration: number = beats / rate;
    if (!(rate > 0 && duration > 0 && Number.isFinite(duration)))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "rate",
        value: rate,
        reason: "the bounce rate must yield a finite positive duration",
        fix: "give a positive number of beats per second",
      });
    return duration;
  }

  /**
   * Bounce a seated foot's heel about its planted ball.
   *
   * Give `rate` and `lift` to raise the heel by that many metres at each
   * complete beat, holding rest through any remaining partial beat. Give
   * `count` and `angle` to fill `start` to `end` with exactly that many beats
   * at the specified peak rocker in degrees. A counted part marks its first
   * `heelPeak` and final `heelDown`. Both forms keep the ball on the support
   * through the window and return the toes to their entry flexion.
   *
   * @param context The occurrence's context.
   * @param props The phases, foot, window and requested heel beats.
   * @returns The rocking leg, toe track and ball plant.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` without a seated
   *   entry and a planted foot, `parameter` on `to` for a reversed or empty
   *   window, `parameter` on `rate` unless a positive beat fits, `parameter`
   *   on `count` unless it is a positive whole number, or `reach` on `lift`
   *   or `angle` when the leg and foot cannot realize the requested rocker.
   */
  export function bounce<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props:
      | IAutoMovieMotionHumanFoot.IBounce<Instant>
      | IAutoMovieMotionHumanFoot.IBounceByCount<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { body, entry }: IAutoMovieMotionHumanActionContext = context;
    const { phases, side } = props;
    const start: number = phases.time(props.start);
    const end: number = phases.time(props.end);
    forward(props.end, start, end);
    const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    if (entry.base.kind !== "seated" || !foot.planted)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: entry.base.kind,
        reason: "heel bouncing needs a seated entry with the bouncing foot planted",
        fix: "sit and plant the bouncing foot before the bounce",
      });
    const counted = "count" in props;
    const count: number | undefined = counted
      ? AutoMovieMotionHumanRefusal.Bound.integer("count", props.count)
      : undefined;
    const period: number = counted
      ? (end - start) / props.count
      : 1 / props.rate;
    const beats: number = count ?? Math.floor((end - start) / period);
    if (!(period > 0 && beats >= 1))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: counted ? "count" : "rate",
        value: counted ? props.count : props.rate,
        reason: "the window must hold at least one complete positive beat",
        fix: "give the window more time or choose a positive rate that fits",
      });
    const frame: IFootCommandFrame = prepareFootCommandFrame(
      context,
      side,
      "bounce",
      start,
    );
    const opening: IAutoMovieRigidTransform | undefined = frame.at?.(0);
    const toes = `${side}Toes` as const;
    const knee = `${side}LowerLeg` as const;
    const posed: IAutoMovieResolvedBones = preparePoseBones(body, [knee])(
      entry.pose,
    );
    const toeEntry: IAutoMoviePose["joints"][number] | undefined =
      entry.pose.joints.find((joint): boolean => joint.bone === toes);
    const toeFlexion: number = toeEntry?.flexion ?? 0;
    const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
    const heel: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "heel")();
    const ankle: IAutoMovieVector3 = opening === undefined
      ? foot.ankle
      : AutoMovieEngineRigidTransform.prepareLocalPoint(opening)(foot.ankle);
    const rotation: IAutoMovieQuaternion = opening === undefined
      ? foot.rotation
      : AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(opening.rotation),
          foot.rotation,
        );
    const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      ankle,
      AutoMovieEngineQuaternion.rotateVector(rotation, ball),
    );
    const joints: IAutoMovieMotionHumanLimits["joints"] =
      AutoMovieMotionHumanLimits.of(context).joints;
    const toeRange: IAutoMovieMotionHumanLimits.IRange | undefined = joints[toes]?.flexion;
    const ankleRange: IAutoMovieMotionHumanLimits.IRange | undefined =
      joints[`${side}Foot`]?.flexion;
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      heel,
      ball,
    );
    const heelHeight: IRockerHeight = rockerHeight(rotation, offset);
    const limit: number = Math.max(
      0,
      Math.min(
        ankleRange === undefined ? 90 : ankleRange.maximum - ankleRange.minimum,
        (Math.atan2(heelHeight.sine, heelHeight.cosine) * 180) / Math.PI,
      ),
    );
    const maximum: number = heelHeight.at(limit) - heelHeight.cosine;
    if (counted
      ? !(props.angle > 0 && props.angle <= limit)
      : !(props.lift > 0 && props.lift <= maximum))
      throw refuseRocker(true);
    const peak: number = counted
      ? props.angle
      : heelHeight.angle(heelHeight.cosine + props.lift);
    const correction: ((angle: number, ankle: IAutoMovieVector3, rotation: IAutoMovieQuaternion) => number) | undefined =
      body.surfaces.sockets[side === "left" ? "toeLeft" : "toeRight"].bone === toes
        ? prepareBounceToe(body, side, toeFlexion, rotation, ankle)
        : undefined;
    const bend: IAutoMovieVector3 = posed[AutoMovieEngineBoneIndex[knee]]!.worldPosition;
    const localBend: IAutoMovieVector3 = opening === undefined
      ? bend
      : AutoMovieEngineRigidTransform.prepareLocalPoint(opening)(bend);
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    // The angle step uses a circular-arc sagitta with half the rigid bound.
    // The fastest part of a minimum-jerk half runs at 15/8 of its mean rate.
    const radius: number = AutoMovieEngineVector3.length(ball);
    const step: number = (360 / Math.PI) * Math.acos(Math.max(
      -1,
      1 - AutoMovieEngineFilmTolerance.RIGID / (2 * radius),
    ));
    const segments: number = Math.max(1, Math.ceil((15 * peak) / (8 * step)));
    const rise: IBounceKey[] = Array.from(
      { length: segments + 1 },
      (_: unknown, index: number): IBounceKey => {
        const u: number = index / segments;
        const angle: number = peak * share(u);
        const rotated: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.multiply(rotation, HUMAN_FOOT_ROTATION_PITCH(angle));
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          pivot,
          AutoMovieEngineQuaternion.rotateVector(rotated, ball),
        );
        const flexion: number =
          angle === 0 ? toeFlexion : (correction?.(angle, point, rotated) ?? toeFlexion);
        if (!(flexion <= (toeRange?.maximum ?? Infinity) &&
              flexion >= (toeRange?.minimum ?? -Infinity)))
          throw refuseRocker();
        return {
          goal: {
            type: index === 0 || index === segments ? "stop" : "pass",
            time: (period * u) / 2,
            goal: { point, bend: localBend, rotation: rotated, reach: "exact" },
            pose: entry.pose,
            ...(opening === undefined ? {} : { frame: opening }),
          },
          flexion,
        };
      },
    );
    const keys: IBounceKey[] = [
      ...rise,
      ...rise.slice(0, -1).reverse().map(
        ({ goal, flexion }: IBounceKey): IBounceKey => ({
          goal: { ...goal, time: period - goal.time },
          flexion,
        }),
      ),
    ];
    const leg: IAutoMovieMotionHumanPreparedLimb = fitFootCommand(
      context,
      side,
      "bounce",
      0,
      period,
      keys.map(({ goal }: IBounceKey): IHumanLimbKey => goal),
      frame.input,
      refuseRocker,
    );
    admitBounceRocker(
      context,
      side,
      leg,
      rise,
      opening,
      ball,
      heel,
      refuseRocker,
    );
    const toe: IAutoMovieMotionHumanPreparedJoint | undefined = correction === undefined
      ? undefined
      : prepareHumanJointTrack({
          bone: toes,
          start: 0,
          end: period,
          blend: "replace",
          angles: keys.map(({ goal, flexion }: IBounceKey) => ({
            type: goal.type === "stop" ? "stop" : "pass",
            time: goal.time,
            value: {
              x: flexion,
              y: toeEntry?.abduction ?? 0,
              z: toeEntry?.twist ?? 0,
            },
          })),
        });
    const times: number[] = [start];
    for (let beat: number = 0; beat < beats; ++beat)
      for (let key: number = 1; key < keys.length; ++key)
        times.push(counted && beat === beats - 1 && key === keys.length - 1
          ? end
          : start + (key === keys.length - 1
              ? (beat + 1) * period
              : beat * period + keys[key]!.goal.time));
    const repeat = prepareFootBounceRepeat(times, beats);
    const window = { start, end };
    return prepareHumanPart({
      tracks: [
        {
          ...leg, ...window,
          position: repeat(leg.position),
          rotation: repeat(leg.rotation),
          swivel: repeat(leg.swivel),
          twist: repeat(leg.twist),
        },
        ...(toe === undefined ? [] : [{ ...toe, ...window, angles: repeat(toe.angles) }]),
      ],
      inputs: frame.input === undefined ? [] : [frame.input],
      contacts: [footCommandContact(side, frame.support, "plant", "ball", start, end, phases.end)],
      ...(counted ? { events: [
        { name: "heelPeak", time: start + period / 2 },
        { name: "heelDown", time: end },
      ] } : {}),
    });

    function refuseRocker(reportRange: boolean = false): AutoMovieMotionHumanRefusal {
      if (!counted)
        return footLiftRefusal(side, props.lift, reportRange ? maximum : undefined);
      return new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "angle",
        value: props.angle,
        ...(reportRange
          ? { feasible: { kind: "range", minimum: 0, maximum: limit, unit: "deg" } }
          : {}),
        reason: `the ${side} foot cannot rock ${props.angle.toFixed(3)} degrees on the planted ball`,
        fix: "ask for a smaller positive rocker angle with the foot planted flat",
      });
    }
  }

  /**
   * Transfer to, press and release a pedal, with a fixed heel or ankle during the stroke.
   *
   * Enter with the ball on a fixed prop's released plate, or give `staging`
   * to leave and return to an entry ground plant. The ball slides on
   * the plate as the foot pitches. Drive the plate's own translation or the
   * independent hinge or slider that carries it. Keep the pelvis within leg
   * reach of the rocker throughout the action.
   *
   * Each press reaches its travel at `start` and begins releasing at `end`.
   * Supply `attack` and `released` to time the minimum-jerk ramps explicitly.
   * With neither boundary authored in a gap, the pedal rests halfway between
   * holds. `down1`, `up1`, and so on mark the holds; `attack1` and `released1`
   * mark authored ramp endpoints. Staging requires those outer ramp endpoints
   * and adds `pedalApproach` and `pedalReturn` at its ground boundaries.
   * Rocker contact is checked at the fitted keys and each moving span's midpoint.
   *
   * @param context The occurrence's context.
   * @param props The foot, the pedal, its articulation and the presses.
   * @returns The leg track, plate contact, articulation drive and events.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `target` or
   *   `articulation` for an incompatible plate or drive. `parameter` on
   *   `presses` for an empty sequence or `presses[i]` for an invalid hold or share.
   *   `reach` on `target` if the ball or pivot cannot hold contact. `parameter`
   *   or `reach` on `staging` for unusable transfer timing or geometry.
   */
  export function pedal<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPedal<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanFootPedal(context, props);
  }

  /**
   * Slide a planted foot on its support and hold it at the stop.
   *
   * Give `along` in metres in the root frame at `start`. It must run along
   * the support plane. The foot keeps its attitude in that frame, moves
   * minimum-jerk from rest to rest, and holds the stop from `end` onward.
   * The contact names the sole midpoint by default, or the ball or heel.
   * That point must already bear on the support. The audit reads a bearing
   * window during travel and a plant after.
   *
   * @param context The occurrence's context.
   * @param props The phases, foot, window, travel and contact part.
   * @returns The sliding leg and its contact windows.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `to` for an empty
   *   or reversed window, `parameter` on `along` for travel out of the
   *   support plane, `base` on `side` when the foot does not bear at the
   *   start, or `reach` on `along` when the leg cannot reach a slide key.
   */
  export function slide<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.ISlide<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases, side }: IAutoMovieMotionHumanFoot.ISlide<Instant> = props;
    const start: number = phases.time(props.start);
    const end: number = phases.time(props.end);
    forward(props.end, start, end);
    const foot: IAutoMovieMotionHumanEntryState.IFoot = context.entry.feet[side];
    if (!foot.planted)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "side",
        value: side,
        reason: "a slide needs a foot that already bears on its support",
        fix: "plant the sliding foot before starting the slide",
      });
    const frame: IFootCommandFrame = prepareFootCommandFrame(
      context,
      side,
      "slide",
      start,
    );
    const opening: IAutoMovieRigidTransform | undefined = frame.at?.(start);
    const inverse: IAutoMovieQuaternion | undefined = opening === undefined
      ? undefined
      : AutoMovieEngineQuaternion.inverse(opening.rotation);
    const beneath: ((t: number) => IAutoMovieMotionHumanPosture) | undefined =
      context.beneath?.length ? prepareHumanBeneath(context) : undefined;
    const posture: IAutoMovieMotionHumanPosture = beneath?.(start) ?? context.entry.posture;
    const assemble = beneath === undefined
      ? undefined
      : prepareAssembleHumanPosture(context.body);
    const first: IAutoMoviePose = assemble?.(posture).pose ?? context.entry.pose;
    const readBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      context.body,
      [`${side}Foot`, `${side}LowerLeg`],
    );
    const bones: IAutoMovieResolvedBones = readBones(first);
    const displayed = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    const bearing: "sole" | "ball" | "heel" = props.part ?? "sole";
    const offset: IAutoMovieVector3 = prepareHumanFootOffset(context.body, side, bearing)();
    if (frame.support.kind === "ground") {
      const elevation: number = frame.support.height ?? 0;
      const height: number =
        displayed.worldPosition.y +
        AutoMovieEngineQuaternion.rotateVector(displayed.worldRotation, offset).y;
      if (Math.abs(height - elevation) > AutoMovieEngineFilmTolerance.RIGID)
        throw new AutoMovieMotionHumanRefusal({
          kind: "base",
          axis: "side",
          value: side,
          reason: `the ${side} ${bearing} is ${(height - elevation).toFixed(3)} m from its support plane`,
          fix: "start with the selected sole part on the support",
        });
    }
    const bend: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition;
    const world: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      props.along,
    );
    const along: IAutoMovieVector3 = inverse === undefined
      ? world
      : AutoMovieEngineQuaternion.rotateVector(inverse, world);
    if (Math.abs(along.y) > AutoMovieEngineFilmTolerance.RIGID)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "along",
        value: along.y,
        reason: "the travel has a component normal to the support",
        fix: "give a travel vector along the support plane",
      });
    const local: ((point: IAutoMovieVector3) => IAutoMovieVector3) | undefined =
      opening === undefined
        ? undefined
        : AutoMovieEngineRigidTransform.prepareLocalPoint(opening);
    const origin: IAutoMovieVector3 = local?.(displayed.worldPosition) ?? displayed.worldPosition;
    const target: IAutoMovieVector3 = AutoMovieEngineVector3.add(origin, {
      ...along,
      y: 0,
    });
    const goal: IHumanLimbKey["goal"] = {
      point: origin,
      bend: local?.(bend) ?? bend,
      rotation: inverse === undefined
        ? displayed.worldRotation
        : AutoMovieEngineQuaternion.multiply(inverse, displayed.worldRotation),
      reach: "exact",
    };
    const closing: IAutoMovieRigidTransform | undefined = frame.at?.(end);
    const last: IAutoMoviePose =
      assemble === undefined || beneath === undefined
        ? first
        : assemble(beneath(end)).pose;
    const track: IAutoMovieMotionHumanPreparedLimb = fitFootCommand(
      context,
      side,
      "slide",
      start,
      phases.end,
      [
        {
          type: "stop",
          time: start,
          pose: first,
          goal,
          ...(opening === undefined ? {} : { frame: opening }),
        },
        {
          type: "stop",
          time: end,
          pose: last,
          goal: { ...goal, point: target },
          ...(closing === undefined ? {} : { frame: closing }),
        },
      ],
      frame.input,
      AutoMovieEngineVector3.length(along),
    );
    const point: IAutoMovieMotionHumanContactWindow.Socket =
      bearing === "sole" ? { type: "point", point: offset } : bearing;
    return prepareHumanPart({
      tracks: [track],
      inputs: frame.input === undefined ? [] : [frame.input],
      contacts: [
        footCommandContact(
          side,
          frame.support,
          "bear",
          point,
          start,
          end,
          phases.end,
        ),
        footCommandContact(
          side,
          frame.support,
          "plant",
          point,
          end,
          phases.end,
          phases.end,
        ),
      ],
    });
  }

  /**
   * Prepare reading where a foot's three sole sockets are on a posture: the heel, the
   * ball and the toe, heel first, each on the bone it rides, so the toe socket
   * of jointed toes moves with the toes.
   *
   * Use it to test where a foot stands, such as whether its sole lies on a
   * platform or how high its lowest point is. Inputs: `side`, the foot. Result:
   * world metres. No refusal; skill and seed change nothing here.
   *
   * Modeled on Unity `Animator.GetBoneTransform` for the foot's sole sockets.
   *
   * @param context The action's context.
   * @param props The foot.
   * @returns The reader, of a posture, the action's entry pose when absent: the
   *   heel, ball and toe sockets, world metres.
   */
  export function prepareSockets(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<IAutoMovieMotionHumanFoot.ISocketsProps, "side">,
  ): (
    posture?: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanFoot.ISocket[] {
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(context.body);
    const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
      context.body,
    );
    const sockets: ReturnType<typeof prepareDisplayedSockets> =
      prepareDisplayedSockets(context.body, props.side);
    return (
      posture?: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanFoot.ISocket[] => {
      const pose: IAutoMoviePose =
        posture === undefined ? context.entry.pose : resolve(posture).pose;
      const bones: IAutoMovieResolvedBones = posed(pose);
      return sockets(bones);
    };
  }

  /**
   * Bind the heel, ball and toe sockets to their displayed bones.
   *
   * The reading preserves that order and places each socket on its own
   * bone, including a toe socket on a separate toe joint.
   * Supply all three socket bones. For demand-filtered FK, request each
   * socket's `bone` from `body.surfaces.sockets` in the resolved map.
   *
   * @param body The performer whose sole sockets will be placed.
   * @param side The foot to read.
   * @returns The reader from displayed bones to sole sockets in world metres.
   */
  export function prepareDisplayedSockets(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieMotionHumanFoot.ISocket[] {
    return prepareHumanFootSockets(body, side);
  }

  /**
   * A foot rotation's heading, pitch and roll, degrees.
   *
   * The heading is read off the foot's lateral axis, which a pitch leaves
   * level, so it holds when the foot points past vertical; the pitch then
   * runs past ±90°. Use it to keep a placed foot's heading while changing its
   * pitch, or to compare two feet's pitches. No refusal; skill and seed change
   * nothing here.
   *
   * Modeled on Unity `Quaternion.eulerAngles`, read off the foot's lateral axis.
   *
   * @param rotation The foot's world rotation from rest.
   * @returns Its heading, pitch and roll, degrees.
   */
  export function attitude(rotation: IAutoMovieQuaternion): IAutoMovieMotionHumanFoot.IAttitude {
    const angles: { heading: number; pitch: number } =
      humanFootHeadingPitch(rotation);
    return {
      heading: angles.heading,
      pitch: angles.pitch,
      roll: humanFootRoll(rotation),
    };
  }

  /**
   * Puts a foot down on a surface and keeps it there over a window: bearing on
   * the ball, the heel, the toe or the whole sole, the sole laid along the
   * surface.
   *
   * Use it for a foot that holds a place while the body acts: a foot on a
   * ladder rung, a braced back foot, a foot on a kerb or a held pedal. To walk
   * somewhere, use `AutoMovieMotionHumanBase.travel` or
   * `AutoMovieMotionHumanStep.toward`; to raise the heel or toes of a planted
   * foot add `rock`; to turn it on the spot, `pivot`.
   *
   * The target's origin is where the bearing point lies and its +Y the
   * surface's outward normal; its heading (+Z) turns the foot. `point` is the
   * bearing socket, the middle of heel and ball (`sole`) when absent. A
   * `frozen` plant (the default) reads the target once at `from` and holds the
   * foot there in the world; a `live` plant holds it in the target's frame,
   * read at every second, for a moving deck, a pedal or a partner's thigh.
   * The leg is keyed at `from` and `to`, blends onto the site over the
   * phases' default opening ramp, holds fully between, and blends off by
   * `to`. The motion's contacts gain a `plant` of the foot over the window,
   * on the prop the target names or on the ground. `freedom` is carried by
   * the contact reader of the target's prop; the foot itself holds the whole
   * frame.
   *
   * Result: a leg track keyed at `from` and `to`, a live input for a `live`
   * plant, and the contact; no event and no default. Skill and seed change
   * nothing here: where a foot goes is the law's choice.
   *
   * Source: foot placement as a two-link leg solved to a surface point with
   * the sole aligned to the surface (Perry and Burnfield, Gait Analysis, 2nd
   * ed., the foot's rockers).
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot, the surface, the bearing point and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `target` when the hip at
   *   the act's entry lies farther from the planted ankle than the straight
   *   leg, with the leg's length feasible (fix: bring the target nearer or
   *   move the base first); `parameter` on `to` when the window does not run
   *   forward (fix: end it after `from`).
   */
  export function plant<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPlant<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    forward(props.end, start, end);
    const offset: IAutoMovieVector3 = prepareHumanFootOffset(
      context.body,
      props.side,
      props.point ?? "sole",
    )();
    const target: (t: number) => IAutoMovieRigidTransform =
      AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target });
    const opening: IAutoMovieRigidTransform = target(start);
    const placed: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: AutoMovieEngineVector3.subtract(
        opening.position,
        AutoMovieEngineQuaternion.rotateVector(opening.rotation, offset),
      ),
      rotation: opening.rotation,
    };
    prepareReachable(context, props.side)(placed.ankle);
    const goal: IAutoMovieHumanLimbGoal = prepareHumanLegGoal(
      context.body,
      props.side,
    )(context.entry.posture, placed, true);
    const live: boolean = props.track === "live";
    const input: string = `foot.plant ${props.side} ${props.start}-${props.end}`;
    // A live goal is the same goal read in the target's frame at `from`: the
    // ankle at minus the bearing offset, the foot turned as the frame.
    const local: (world: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.prepareLocalPoint(opening);
    const held: IHumanLimbKey["goal"] = live
      ? {
          ...goal,
          point: local(goal.point),
          bend: local(goal.bend),
          rotation: AutoMovieEngineQuaternion.identity(),
        }
      : { ...goal, rotation: placed.rotation };
    return prepareHumanPart({
      tracks: [
        prepareHumanLimbTrack({
          body: context.body,
          limb: `${props.side}Leg`,
          ...(live ? { input } : {}),
          ...humanInfluenceKeys(
            props.phases.influence({ start: props.start, end: props.end }),
          ),
          command: "AutoMovieMotionHumanFoot.plant",
          ...(context.work === undefined ? {} : { work: context.work }),
          keys: [start, end].map(
            (time: number): IHumanLimbKey => ({
              type: "stop",
              time,
              goal: held,
              pose: context.entry.pose,
              ...(live ? { frame: target(time) } : {}),
            }),
          ),
        }),
      ],
      inputs: live ? [{ name: input, target: props.target }] : [],
      contacts: [
        {
          part: `${props.side}Foot`,
          kind: "plant",
          support: support(context, props.target),
          start: start / props.phases.end,
          end: end / props.phases.end,
        },
      ],
    });
  }

  /**
   * Keeps a foot's existing floor plant until a named release.
   *
   * Use this when an action starts from its predecessor's displayed foot
   * pose, such as before take-off. The ankle and rotation stay fixed in world
   * space from `start` to `to`. The part reuses the entry's ground contact
   * and is empty when the foot enters unplanted or on a prop. Use `plant` to
   * establish a new contact or to follow a moving support.
   *
   * Result: a leg track keyed at `start` and `to`, on which the leg closes as
   * the body moves, and the entry's ground contact over the window; no event
   * and no default. Skill and seed leave the foot's placement fixed. The leg
   * is a two-link fit as in {@link plant}.
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot and its release instant.
   * @returns The part and its inherited ground contact.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `to` if it does not
   *   follow `start`; choose a later release instant.
   */
  export function keep<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IKeep<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time("start");
    const end: number = props.phases.time(props.end);
    forward(props.end, start, end);
    const foot: IAutoMovieMotionHumanEntryState.IFoot =
      props.side === "left"
        ? context.entry.feet.left
        : context.entry.feet.right;
    const support: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      context.entry.supports.find(
        (entry: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          entry.part === `${props.side}Foot` &&
          entry.kind === "plant" &&
          entry.support.kind === "ground",
      );
    if (!foot.planted || support === undefined) return prepareHumanPart({});
    const goal: IAutoMovieHumanLimbGoal = prepareHumanLegGoal(
      context.body,
      props.side,
    )(context.entry.posture, foot, true);
    return prepareHumanPart({
      tracks: [
        prepareHumanLimbTrack({
          body: context.body,
          limb: `${props.side}Leg`,
          start,
          end,
          command: "AutoMovieMotionHumanFoot.keep",
          ...(context.work === undefined ? {} : { work: context.work }),
          keys: [start, end].map(
            (time: number): IHumanLimbKey => ({
              type: "stop",
              time,
              goal: { ...goal, rotation: foot.rotation },
              pose: context.entry.pose,
            }),
          ),
        }),
      ],
      contacts: [
        {
          ...support,
          start: start / props.phases.end,
          end: end / props.phases.end,
        },
      ],
    });
  }

  /**
   * Raises a planted foot's heel over its ball, or its toes over its heel, by
   * an angle and sets it flat again over a window, the other end staying where
   * it was on the floor.
   *
   * Use it for a rise onto the toes (a reach on tiptoe, the forefoot rocker of
   * a push-off held in place: `point: "ball"`) or a toe tap with the heel down
   * (`point: "heel"`). The foot must enter planted. To turn the foot on the
   * spot use `pivot`; to lift it off the floor, a step
   * (`AutoMovieMotionHumanStep`).
   *
   * `angle` is the rock at its peak, degrees, positive raising the free end.
   * The rock rises from the entry's pitch at `from` to `angle` at `peak` (the
   * window's middle when absent), holds it to `until` (`peak` when absent)
   * and is back at `to`, minimum-jerk on the rise and the fall
   * (`Phases.progress`): a rise onto the toes arriving with a reach, held
   * through its hold, names all four. The held socket keeps the floor point
   * it had at the entry, within the film's slip bound, and the foot keeps its
   * entry heading. A `pivot` of the same foot over the same window replaces
   * the rock there, so rock and turn one foot in turn.
   *
   * Result: a leg track keyed at `from`, `peak`, `until` and `to`, with pass
   * keys between where the turning foot needs them to hold its socket; no
   * event and no default. Skill and seed change nothing here.
   *
   * Source: the heel and forefoot rockers of stance (Perry and Burnfield,
   * Gait Analysis, 2nd ed.).
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot, the fixed point, the angle and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `angle` beyond the
   *   ankle's plantar flexion (`ball`) or dorsiflexion (`heel`) range, with
   *   that range feasible (fix: ask for a smaller angle); `parameter` on
   *   `peak` or `until` when the four instants are out of order or the window
   *   does not run forward; `base` on `side` when the foot does not enter
   *   planted (fix: plant it first).
   */
  export function rock<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IRock<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const joints: IAutoMovieMotionHumanLimits["joints"] =
      AutoMovieMotionHumanLimits.of(context).joints;
    const ankle: IAutoMovieMotionHumanLimits.IRange | undefined = (
      props.side === "left" ? joints.leftFoot : joints.rightFoot
    )?.flexion;
    // A heel raised over the ball plantar-flexes the ankle (negative
    // flexion); toes raised over the heel dorsiflex it (positive).
    const room: number =
      ankle === undefined
        ? Infinity
        : props.point === "ball"
          ? -ankle.minimum
          : ankle.maximum;
    if (!(props.angle >= 0 && props.angle <= room))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "angle",
        value: props.angle,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: Number.isFinite(room) ? room : null,
          unit: "degrees",
        },
        reason: `a ${props.angle} degree rock about the ${props.point} is beyond the ankle's ${room.toFixed(0)} degree ${props.point === "ball" ? "plantar flexion" : "dorsiflexion"}`,
        fix: "ask for a smaller angle",
      });
    // Toes up is positive pitch: the heel raised over the ball pitches the
    // toes down, the toes raised over the heel pitch them up.
    const sign: number = props.point === "ball" ? -1 : 1;
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    const peak: number =
      props.peak === undefined
        ? (start + end) / 2
        : props.phases.time(props.peak);
    const fall: number =
      props.holdEnd === undefined ? peak : props.phases.time(props.holdEnd);
    if (!(start <= peak && peak <= fall && fall <= end && start < end))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: props.holdEnd === undefined ? "peak" : "until",
        value: props.holdEnd ?? props.peak ?? null,
        reason: `the rock's instants must run from, peak, until, to in order over a window that runs forward`,
        fix: "name a peak and an until inside the window, in order",
      });
    return turned(context, props, {
      command: "AutoMovieMotionHumanFoot.rock",
      axis: "pitch",
      stops: [start, peak, fall, end],
      turn: prepareRocked(sign, props.angle, { start, peak, fall, end }),
    });
  }

  /**
   * Turns a planted foot about its ball or heel and holds the turn to the
   * act's end. The chosen socket stays on the floor.
   *
   * Use it for the rear-foot pivot of a rear-hand punch or a throw, the
   * support foot of a round kick, and a turn in place before a step. The foot
   * must enter planted. To raise the heel, use `rock` over another window; to
   * step the foot to a new place, `AutoMovieMotionHumanStep`.
   *
   * `yaw` is the turn at `to` from the entry's heading, degrees about +Y,
   * positive turning the toes outward (away from the body's midline) for
   * either foot, so a left and a right pivot mirror each other. The turn grows
   * on the phases' minimum-jerk progress from `from` to `to` and holds after.
   * The socket keeps its floor point from the entry, within the film's slip
   * bound, and the foot keeps its entry pitch. A `rock` of the same foot over
   * the same window replaces the pivot there.
   *
   * Result: a leg track from `from` to the act's end, keyed at `from`, `to`
   * and the end, with pass keys between where the turning foot needs them to
   * hold its socket; no event and no default. Skill and seed change nothing
   * here.
   *
   * Source: pivoting on the ball of the foot in striking footwork (IBA
   * coaching manual); spin turns on the ball in turning gait (Hase and Stein
   * 1999).
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot, the point, the yaw and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `yaw` beyond the hip's
   *   external (outward) or internal (inward) rotation range, with that range
   *   feasible (fix: turn the pelvis with the foot, `Trunk.turn`, or ask for
   *   less); `parameter` on `to` when the window does not run forward (fix:
   *   end it after `from`); `base` on `side` when the foot does not enter
   *   planted (fix: plant it first).
   */
  export function pivot<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPivot<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const joints: IAutoMovieMotionHumanLimits["joints"] =
      AutoMovieMotionHumanLimits.of(context).joints;
    const hip: IAutoMovieMotionHumanLimits.IRange | undefined = (
      props.side === "left" ? joints.leftUpperLeg : joints.rightUpperLeg
    )?.twist;
    // Positive twist is external rotation, the toes turned outward.
    const minimum: number = hip?.minimum ?? -Infinity;
    const maximum: number = hip?.maximum ?? Infinity;
    if (!(props.yaw >= minimum && props.yaw <= maximum))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "yaw",
        value: props.yaw,
        feasible: {
          kind: "range",
          minimum: Number.isFinite(minimum) ? minimum : null,
          maximum: Number.isFinite(maximum) ? maximum : null,
          unit: "degrees",
        },
        reason: `a ${props.yaw} degree pivot is beyond the hip's rotation range`,
        fix: "turn the pelvis with the foot (Trunk.turn) or ask for less",
      });
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    forward(props.end, start, end);
    // +X is the body's left, so a left foot turns outward with +yaw about +Y
    // and a right foot with -yaw.
    const outward: number = props.side === "left" ? 1 : -1;
    const ratio: (t: number) => number = props.phases.ratio(
      props.start,
      props.end,
    );
    return turned(context, props, {
      command: "AutoMovieMotionHumanFoot.pivot",
      axis: "heading",
      stops: [start, end, props.phases.end],
      turn: (t: number): number => outward * props.yaw * ratio(t),
    });
  }
}

interface IFootPatternFrame {
  target: IAutoMovieMotionFrameTargetWorld;
  relativeRotation: IAutoMovieQuaternion;
}

type IFootPatternStep = Pick<IAutoMovieMotionHumanBase.IFootfall<string>, "side" | "target">;

/** Bind the body's forward axes at a foot while retaining its displayed attitude. */
function footprintFrame(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  heading: IAutoMovieQuaternion,
  inverse: IAutoMovieQuaternion,
): IFootPatternFrame {
  return {
    target: {
      type: "world",
      transform: {
        position: entryFootPoint(context, side, "ball"),
        rotation: heading,
      },
    },
    relativeRotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        inverse,
        context.entry.feet[side].rotation,
      ),
    ),
  };
}

/** Read a material sole or ball point on the displayed entry foot. */
function entryFootPoint(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  point: "ball" | "sole",
): IAutoMovieVector3 {
  return AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: `${point}${side === "left" ? "Left" : "Right"}` },
  })(0).position;
}

/*
 * Refuses a window that does not run forward, on the instant that ends it.
 */
function forward(instant: string, start: number, end: number): void {
  if (!(end > start))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: instant,
      reason: `the window ends at ${end.toFixed(3)} s, not after its start at ${start.toFixed(3)} s`,
      fix: "end the window after its start",
    });
}

/** The entry support and the evaluator input that reads it when it can move. */
interface IFootCommandFrame {
  support: IAutoMovieMotionHumanContactWindow.ISupport;
  input?: IAutoMovieMotionHumanPreparedInput;
  at?(t: number): IAutoMovieRigidTransform;
}

/** Bind a foot's existing support as a live input when it has a scene frame. */
function prepareFootCommandFrame(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  command: "bounce" | "slide",
  start: number,
): IFootCommandFrame {
  const support: IAutoMovieMotionHumanContactWindow.ISupport =
    HumanSupportFrame.contact(context, `${side}Foot`);
  if (support.kind === "ground") return { support };
  let target: IAutoMovieMotionFrameTarget;
  if (support.kind === "prop")
    target = support.point === undefined
      ? { type: "root", entity: support.subject }
      : { type: "site", entity: support.subject, site: support.point };
  else {
    const site: ReturnType<typeof personContactSupport> = personContactSupport(
      support,
    );
    target = site.type === "bone"
      ? { type: "link", entity: support.subject, link: site.bone }
      : { type: "site", entity: support.subject, site: site.region };
  }
  return {
    support,
    input: { name: `foot.${command} ${side} ${start}`, target },
    at: AutoMovieMotionHumanFrame.prepareAt(context, { target }),
  };
}

/** Express the command's contact window in action shares. */
function footCommandContact(
  side: AutoMovieHumanSide,
  support: IAutoMovieMotionHumanContactWindow.ISupport,
  kind: "plant" | "bear",
  socket: IAutoMovieMotionHumanContactWindow.Socket,
  start: number,
  end: number,
  duration: number,
): IAutoMovieMotionHumanContactWindow {
  return {
    part: `${side}Foot`,
    support,
    kind,
    socket,
    start: start / duration,
    end: end / duration,
  };
}

/** Prepare the limb keys and name an exact reach failure on the authored input. */
function fitFootCommand(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  command: "bounce" | "slide",
  start: number,
  end: number,
  keys: IHumanLimbTrackKeys["keys"],
  input: IAutoMovieMotionHumanPreparedInput | undefined,
  distance: number | (() => AutoMovieMotionHumanRefusal),
): IAutoMovieMotionHumanPreparedLimb {
  try {
    return prepareHumanLimbTrack({
      body: context.body,
      limb: `${side}Leg`,
      start,
      end,
      command: `AutoMovieMotionHumanFoot.${command}`,
      ...(input === undefined ? {} : { input: input.name }),
      ...(context.work === undefined ? {} : { work: context.work }),
      keys,
    });
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach")
      throw error;
    if (typeof distance === "function") throw distance();
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "along",
      value: distance,
      reason: error.reason,
      fix: "shorten the slide or move the base with the foot",
    });
  }
}

/** A heel rise the seated rocker or its toe cannot realize. */
function footLiftRefusal(
  side: AutoMovieHumanSide,
  lift: number,
  maximum?: number,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "lift",
    value: lift,
    ...(maximum === undefined
      ? {}
      : { feasible: { kind: "range", minimum: 0, maximum, unit: "m" } }),
    reason: `the ${side} foot cannot raise its heel ${lift.toFixed(3)} m about the planted ball`,
    fix: "ask for a smaller positive heel rise with the foot planted flat",
  });
}

/** The height of a socket on a lateral rocker, omitting its constant X term. */
interface IRockerHeight {
  sine: number;
  cosine: number;
  at(angle: number): number;
  angle(height: number): number;
}

function rockerHeight(
  rotation: IAutoMovieQuaternion,
  { y, z }: IAutoMovieVector3,
): IRockerHeight {
  const cosine: number = AutoMovieEngineQuaternion.rotateVector(rotation, {
    x: 0,
    y,
    z,
  }).y;
  const sine: number = AutoMovieEngineQuaternion.rotateVector(rotation, {
    x: 0,
    y: -z,
    z: y,
  }).y;
  const radius: number = Math.hypot(sine, cosine);
  // Measure the inverse from the entry root, including falling heights
  // whose slope is negative (the toe lies forward of the rocker).
  const forward: number = sine < 0 ? -1 : 1;
  const phase: number = Math.asin(Math.max(-1, Math.min(1, cosine / radius)));
  return {
    sine,
    cosine,
    at: (angle: number): number => {
      const radians: number = (angle * Math.PI) / 180;
      return sine * Math.sin(radians) + cosine * Math.cos(radians);
    },
    angle: (height: number): number =>
      (forward *
        (Math.asin(Math.max(-1, Math.min(1, height / radius))) - phase) * 180) /
        Math.PI,
  };
}

/** Counter-rotate the articulated toe as the MTP joint moves in the rocker. */
function prepareBounceToe(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
  entry: number,
  rotation: IAutoMovieQuaternion,
  ankle: IAutoMovieVector3,
): (angle: number, point: IAutoMovieVector3, rocked: IAutoMovieQuaternion) => number {
  // Retain the toe pad's height as in everyday/internal/seatedHeelBounce.ts.
  const mtp: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "mtp")();
  const toe: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "toe")(
    entry,
  );
  const height: IRockerHeight = rockerHeight(
    rotation,
    AutoMovieEngineVector3.subtract(toe, mtp),
  );
  const neutral: number =
    ankle.y + AutoMovieEngineQuaternion.rotateVector(rotation, mtp).y + height.cosine;
  return (angle: number, point: IAutoMovieVector3, rocked: IAutoMovieQuaternion): number => {
    const centre: number =
      point.y + AutoMovieEngineQuaternion.rotateVector(rocked, mtp).y;
    return entry + angle - height.angle(neutral - centre);
  };
}

/** Confirm the fitted forefoot and heel at each distinct rise key. */
function admitBounceRocker(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  track: IAutoMovieMotionHumanPreparedLimb,
  rise: readonly IBounceKey[],
  frame: IAutoMovieRigidTransform | undefined,
  ball: IAutoMovieVector3,
  heel: IAutoMovieVector3,
  refuse: () => AutoMovieMotionHumanRefusal,
): void {
  const lay: ReturnType<typeof prepareLayPreparedLimb> = prepareLayPreparedLimb(
    context.body,
    frame === undefined ? track : { ...track, source: 0 },
  );
  const foot: ReturnType<typeof preparePlacePreparedBone> =
    preparePlacePreparedBone(context.body, `${side}Foot`);
  const neutral: IAutoMovieMotionHumanPosture =
    prepareHumanBeneath({ ...context, beneath: [] })(0);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const inputs: readonly IAutoMovieMotionFrameSample[] = frame === undefined
    ? []
    : [
        {
          transform: frame,
          velocity: zero,
          angularVelocity: zero,
          acceleration: zero,
        },
      ];
  const world: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> | undefined =
    frame === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareCompose(frame);
  for (const { goal: key } of rise) {
    const local: IAutoMovieRigidTransform = {
      position: key.goal.point,
      rotation: key.goal.rotation,
    };
    const target: IAutoMovieRigidTransform = world?.(local) ?? local;
    const asked: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
      AutoMovieEngineRigidTransform.preparePoint(target);
    const shown: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
      AutoMovieEngineRigidTransform.preparePoint(
        foot(lay(key.time, inputs, neutral)),
      );
    if (
      AutoMovieEngineVector3.distance(shown(ball), asked(ball)) > AutoMovieEngineFilmTolerance.RIGID ||
      AutoMovieEngineVector3.distance(shown(heel), asked(heel)) > AutoMovieEngineFilmTolerance.RIGID
    )
      throw refuse();
  }
}

/** A leg key and the toe flexion it needs. */
interface IBounceKey {
  goal: IHumanLimbKey;
  flexion: number;
}

/** Repeat one beat's coefficients on a shared clock without fitting again. */
function prepareFootBounceRepeat(
  times: readonly number[],
  beats: number,
): (curve: IAutoMovieMotionHumanPreparedCurve) => IAutoMovieMotionHumanPreparedCurve {
  return (curve: IAutoMovieMotionHumanPreparedCurve): IAutoMovieMotionHumanPreparedCurve => {
    const coefficients: number[] = [];
    const origins: number[] | undefined = curve.origins === undefined
      ? undefined
      : [];
    for (let beat: number = 0; beat < beats; ++beat) {
      coefficients.push(...curve.coefficients);
      if (curve.origins !== undefined) origins?.push(...curve.origins);
    }
    return {
      ...curve,
      times,
      coefficients,
      ...(origins === undefined ? {} : { origins }),
    };
  };
}

/*
 * A rock's angle at a second: risen to its peak, held, and fallen flat again.
 */
function prepareRocked(
  sign: number,
  angle: number,
  stops: { start: number; peak: number; fall: number; end: number },
): (t: number) => number {
  // A span of no length refuses where it is read, not before.
  const span: (from: number, to: number) => (value: number) => number = (
    from: number,
    to: number,
  ): ((value: number) => number) =>
    from === to
      ? (value: number): number =>
          AutoMovieMotionHumanPhases.prepareProgress({ from, to })(value)
      : AutoMovieMotionHumanPhases.prepareProgress({ from, to });
  const rise: (value: number) => number = span(stops.start, stops.peak);
  const fall: (value: number) => number = span(stops.fall, stops.end);
  return (t: number): number =>
    sign *
    angle *
    (t < stops.peak
      ? rise(t)
      : t < stops.fall || stops.fall === stops.end
        ? 1
        : 1 - fall(t));
}

/*
 * Refuses a planted ankle farther from the hip than the straight leg: the
 * hip's place on the entry pose against the leg's rest length from hip to
 * ankle.
 */
function prepareReachable(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (ankle: IAutoMovieVector3) => void {
  const upper: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperLeg
      : AutoMovieEngineBoneIndex.rightUpperLeg;
  const foot: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftFoot
      : AutoMovieEngineBoneIndex.rightFoot;
  const hip: IAutoMovieVector3 = preparePoseBones(context.body)(
    context.entry.pose,
  )[upper]!.worldPosition;
  const length: number = AutoMovieEngineVector3.distance(
    context.body.rest[upper]!,
    context.body.rest[foot]!,
  );
  return (ankle: IAutoMovieVector3): void => {
    const distance: number = AutoMovieEngineVector3.distance(hip, ankle);
    if (distance > length)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: distance,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: length,
          unit: "metres",
        },
        reason: `the ${side} ankle would lie ${distance.toFixed(3)} m from the hip, beyond the ${length.toFixed(3)} m leg`,
        fix: "bring the target nearer or move the base first",
      });
  };
}

/*
 * The contact's support: the prop or performer whose site the foot stands
 * on, or the ground.
 */
function support(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanContactWindow.ISupport {
  return target.type === "site"
    ? {
        kind: "prop",
        subject: target.entity ?? context.subject,
        point: target.site,
        carries: false,
      }
    : { kind: "ground" };
}

/*
 * A planted foot turned about one sole socket, as a leg track keyed in the
 * world: the socket kept on its entry floor point, one attitude axis turned
 * by `turn` from the entry's and the other kept at the entry's.
 *
 * Keys stand at the turn's stops. The ankle swings on an arc about the
 * socket, which a curve through two keys follows along their chord, so each
 * turning segment is split by pass keys at equal seconds until the turn
 * between neighbours is at most the angle whose chord sags the film's slip
 * bound at the socket's distance `r` from the ankle, `2 acos(1 - SLIP / r)`
 * (the sagitta of a circular arc). `turn` is read at keys alone.
 */
function turned<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props:
    | IAutoMovieMotionHumanFoot.IRock<Instant>
    | IAutoMovieMotionHumanFoot.IPivot<Instant>,
  turning: ITurning,
): IAutoMovieMotionHumanPreparedPart {
  const foot: IAutoMovieMotionHumanEntryState.IFoot =
    props.side === "left" ? context.entry.feet.left : context.entry.feet.right;
  if (!foot.planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "side",
      value: props.side,
      reason: `the ${props.side} foot does not enter planted`,
      fix: "plant the foot first (the base or Foot.plant) or turn the other foot",
    });
  const offset: IAutoMovieVector3 = prepareHumanFootOffset(
    context.body,
    props.side,
    props.point,
  )();
  const leg: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    context.body,
    props.side,
  );
  const attitude: { heading: number; pitch: number } = humanFootHeadingPitch(
    foot.rotation,
  );
  const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    foot.ankle,
    AutoMovieEngineQuaternion.rotateVector(foot.rotation, offset),
  );
  const step: number =
    (2 *
      Math.acos(
        Math.max(
          -1,
          1 -
            AutoMovieEngineFilmTolerance.SLIP /
              AutoMovieEngineVector3.length(offset),
        ),
      ) *
      180) /
    Math.PI;
  const split: (start: number, end: number) => number = prepareSplit(
    turning,
    step,
  );
  const stops: number[] = turning.stops.filter(
    (time: number, i: number): boolean =>
      i === 0 || time > turning.stops[i - 1]!,
  );
  const times: { type: "stop" | "pass"; time: number }[] = stops.flatMap(
    (time: number, i: number): { type: "stop" | "pass"; time: number }[] => {
      if (i === 0) return [{ type: "stop", time }];
      const start: number = stops[i - 1]!;
      const count: number = split(start, time);
      return Array.from(
        { length: count },
        (_: unknown, k: number): { type: "stop" | "pass"; time: number } => ({
          type: k === count - 1 ? "stop" : "pass",
          time: start + ((k + 1) * (time - start)) / count,
        }),
      );
    },
  );
  return prepareHumanPart({
    tracks: [
      prepareHumanLimbTrack({
        body: context.body,
        limb: `${props.side}Leg`,
        start: stops[0]!,
        end: stops[stops.length - 1]!,
        command: turning.command,
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: times.map(
          (at: {
            type: "stop" | "pass";
            time: number;
          }): IHumanLimbKey => {
            const added: number = turning.turn(at.time);
            const rotation: IAutoMovieQuaternion = HumanFootRotation(
              attitude.heading + (turning.axis === "heading" ? added : 0),
              attitude.pitch + (turning.axis === "pitch" ? added : 0),
            );
            return {
              type: at.type,
              time: at.time,
              goal: {
                ...leg(
                  context.entry.posture,
                  {
                    rotation,
                    ankle: AutoMovieEngineVector3.subtract(
                      socket,
                      AutoMovieEngineQuaternion.rotateVector(rotation, offset),
                    ),
                  },
                  true,
                ),
                rotation,
              },
              pose: context.entry.pose,
            };
          },
        ),
      }),
    ],
  });
}

/*
 * The fewest equal pieces of a turning segment, from `start` to `end`
 * seconds, whose neighbouring keys turn at most `step` degrees apart.
 */
function prepareSplit(
  turning: ITurning,
  step: number,
): (start: number, end: number) => number {
  return (start: number, end: number): number => {
    for (let count: number = 1; ; ++count) {
      let within: boolean = true;
      for (let k: number = 0; k < count && within; ++k)
        within =
          Math.abs(
            turning.turn(start + ((k + 1) * (end - start)) / count) -
              turning.turn(start + (k * (end - start)) / count),
          ) <= step;
      if (within) return count;
    }
  };
}

/*
 * How a planted foot turns: the command, the attitude axis turned, the
 * turn's stops, seconds, and the turn at a key's second, degrees.
 */
interface ITurning {
  command: string;
  axis: "heading" | "pitch";
  stops: readonly number[];
  turn: (t: number) => number;
}
