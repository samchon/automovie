import {
  type AutoMovieGenericGesture,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  type IAutoMovieClip,
  type IAutoMovieCreateDynamicActorExtendClip,
  type IAutoMovieCreateDynamicActorJabClip,
  type IAutoMovieCreateDynamicActorPoseClip,
  type IAutoMovieEntity,
  IAutoMovieGait,
  type IAutoMovieGaitCycle,
  IAutoMovieGaitLimb,
  type IAutoMovieImportedNodeMotionProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  type IAutoMovieMotionClipBridge,
  type IAutoMovieMotionKeyTolerance,
  type IAutoMovieMotionPose,
  type IAutoMovieMotionToClip,
  type IAutoMovieNode,
  type IAutoMoviePlacement,
  IAutoMoviePose,
  type IAutoMovieProfile,
  IAutoMovieQuaternion,
  type IAutoMovieRecoilPush,
  type IAutoMovieRigidTransform,
  type IAutoMovieSkeleton,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineEntity } from "../entity/AutoMovieEngineEntity";
import { pendingKernel } from "../internal/pendingKernel";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { actorWeightedArmPose } from "../perform/internal/actorWeightedArmPose";
import { AutoMovieEngineMotionRootNodeId } from "../resolve/AutoMovieEngineMotionRootNodeId";
import { AutoMovieEngineResolve } from "../resolve/AutoMovieEngineResolve";
import { lerpChannelValues } from "../resolve/internal/lerpChannelValues";
import { slerpChannelValues } from "../resolve/internal/slerpChannelValues";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { importedNodeClipToMotion } from "./internal/importedNodeClipToMotion";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEnginePhysics } from "../physics/AutoMovieEnginePhysics";
import { selectMotionKnots } from "./internal/selectMotionKnots";

/** Public operations for Auto Movie Engine Motion Clip. */
export namespace AutoMovieEngineMotionClip {
  /**
   * Evaluate one gait row's clinical-axis angle in degrees at cycle time t in
   * seconds. Stance sweeps +amplitude to -amplitude, swing returns, phase offsets
   * the wrapped cycle and neutral shifts both halves; optional easing shapes each
   * half.
   */
  export function gaitLimbFlexion(
    limb: IAutoMovieGaitLimb,
    seconds: number,
    period: number,
  ): number {
    if (period <= 0) throw new Error("gait period must be positive");
    if (limb.duty <= 0) throw new Error("gait limb duty must be in (0, 1)");
    if (limb.duty >= 1) throw new Error("gait limb duty must be in (0, 1)");

    const u: number = wrap01(seconds / period + limb.phase);
    const a: number = limb.amplitude;
    const swing: number =
      u < limb.duty
        ? a *
          (1 -
            2 *
              gaitPhaseEase(
                limb.stanceEasing,
                limb.stanceBezier,
                u / limb.duty,
              ))
        : -a +
          2 *
            a *
            gaitPhaseEase(
              limb.swingEasing,
              limb.swingBezier,
              (u - limb.duty) / (1 - limb.duty),
            );
    return (limb.neutral ?? 0) + swing;
  }

  /**
   * Bake admitted clinical motion into general node tracks at a positive sample
   * rate, default24Hz, with matching rig clinical tables. Full local bone
   * rotations and rigid root translation/rotation reproduce FK at bake times;
   * bone/root scale is ignored as in resolvePose, expressions are omitted, and
   * inter-sample quaternion interpolation approximates clinical easing rather
   * than preserving it exactly. An optional tolerance keeps per track only the
   * bake samples, plus the motion's keyframe times, that its playback needs to
   * stay within the bound at every one of them.
   */
  export function motionToClip(
    props: IAutoMovieMotionToClip.IProps,
  ): IAutoMovieMotionClipBridge {
    const { motion, skeleton }: IAutoMovieMotionToClip.IProps = props;
    const prefix: string = props.nodePrefix ?? "";
    const sampleRate: number = props.sampleRate ?? DEFAULT_SAMPLE_RATE;
    if (sampleRate <= 0)
      throw new Error(
        `motionToClip sampleRate must be > 0, but was ${sampleRate}`,
      );
    if (motion.duration <= 0)
      throw new Error(
        `motionToClip motion "${motion.id}" duration must be > 0, but was ${motion.duration}`,
      );
    if (motion.keyframes.length === 0)
      throw new Error(
        `motionToClip motion "${motion.id}" must have keyframes to bake`,
      );

    const boneNames: AutoMovieHumanoidBone[] = skeleton.bones.map(
      (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
    );
    const articulated: boolean[] = boneNames.map((): boolean => false);
    let hasRoot: boolean = false;
    for (const frame of motion.keyframes) {
      for (const joint of frame.pose.joints) {
        const at: number = boneNames.indexOf(joint.bone);
        if (at < 0)
          throw new Error(
            `motionToClip motion "${motion.id}" articulates bone "${joint.bone}" that skeleton "${skeleton.id}" does not have`,
          );
        articulated[at] = true;
      }
      if (frame.pose.root !== null) hasRoot = true;
    }

    const nodes: IAutoMovieNode[] = AutoMovieEngineResolve.lowerSkeletonNodes({
      skeleton,
      prefix,
    });
    const jointAxes: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
    > = AutoMovieEngineKinematics.skeletonJointAxes(skeleton, props.jointAxes);
    const tolerance: IAutoMovieMotionKeyTolerance | undefined = props.tolerance;
    const grid: IReferenceGrid =
      tolerance === undefined
        ? {
            times: AutoMovieEngineMotionSampling.sampleTimes(
              motion.duration,
              sampleRate,
            ),
            branches: [],
          }
        : referenceGrid(motion, sampleRate);
    const times: number[] = grid.times;
    const samples: IAutoMoviePose[] = times.map(
      (time: number): IAutoMoviePose =>
        AutoMovieEngineMotionSampling.samplePose(motion, time),
    );

    const tracks: IAutoMovieTrack[] = [];
    if (hasRoot) {
      tracks.push(
        rootTrack(times, samples, "translation", prefix),
        rootTrack(times, samples, "rotation", prefix),
      );
    }
    // Deterministic track order: skeleton declaration order, articulated only.
    // An unarticulated bone keeps its node rest transform, which already equals
    // resolvePose's identity-articulation local rotation.
    for (const bone of skeleton.bones) {
      if (!articulated[boneNames.indexOf(bone.bone)]) continue;
      const values: number[] = [];
      for (const { joints } of samples) {
        const joint: IAutoMovieJointPose | undefined = joints.find(
          (candidate: IAutoMovieJointPose): boolean =>
            candidate.bone === bone.bone,
        );
        const articulation: IAutoMovieQuaternion =
          joint === undefined
            ? AutoMovieEngineQuaternion.identity()
            : AutoMovieEngineKinematics.jointToQuaternion(
                joint,
                jointAxes[bone.bone],
                props.restFrames?.[bone.bone],
              );
        const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          bone.rest.rotation,
          articulation,
        );
        values.push(local.x, local.y, local.z, local.w);
      }
      tracks.push({
        channel: {
          kind: "node",
          node: `${prefix}${bone.bone}`,
          path: "rotation",
        },
        times: [...times],
        values,
        interpolation: "linear",
      });
    }

    return {
      clip: {
        id: motion.id,
        name: null,
        duration: motion.duration,
        loop: motion.loop,
        tracks:
          tolerance === undefined
            ? tracks
            : tracks.map(
                (track: IAutoMovieTrack): IAutoMovieTrack =>
                  reduceTrack(track, grid.branches, tolerance),
              ),
      },
      nodes,
    };
  }

  /**
   * Bake an entity plan's world root placement to a staged node clip.
   *
   * The pose reader receives film seconds. Non-looping translation and rotation
   * tracks write shot-local seconds, keeping the active span's endpoints and
   * exact named instants alongside the regular samples. Linear position
   * interpolation and quaternion slerp approximate the plan between keys. The
   * first key gives the node authority when the plan enters the shot, and the
   * last pose holds under the ordinary object-motion reader. With link
   * bindings, the plan's posed rig also drives declared prop joints with
   * translation and rotation relative to their staged parents. Sample a
   * continuous joint densely enough to resolve its turn between keys.
   *
   * @throws {RangeError} If the shot window has no finite positive duration,
   *   has no overlap with the plan, cannot distinguish the key times, or the
   *   sample rate cannot produce a bounded ordered grid. Bindings must name
   *   unique rig links and unit-scale joint nodes with matching parents.
   */
  export function entityPlanToClip<Link extends string>(
    props:
      | IAutoMovieMotionToClip.IEntityProps<Link>
      | IAutoMovieMotionToClip.IEntityArticulatedProps<Link>,
  ): IAutoMovieClip {
    const { id, node, plan, window = plan, sampleRate = 24 } = props;
    const duration: number = window.to - window.from;
    if (!(duration > 0 && duration < Infinity))
      throw new RangeError(
        "The entity clip needs a finite positive shot window.",
      );
    const start: number = Math.max(window.from, plan.from);
    const end: number = Math.min(window.to, plan.to);
    if (!(start <= end))
      throw new RangeError("The entity plan must overlap its shot window.");
    if (sampleRate !== null && !(sampleRate > 0 && sampleRate < Infinity))
      throw new RangeError(
        "The entity clip needs a finite positive sample rate.",
      );

    const filmTimes: number[] = (
      sampleRate === null
        ? [start, end]
        : AutoMovieEngineMotionSampling.windowSampleTimes(
            start,
            end,
            sampleRate,
          )
    ).slice();
    for (const instant of plan.instants)
      if (
        instant.seconds >= start &&
        instant.seconds <= end &&
        !filmTimes.includes(instant.seconds)
      )
        filmTimes.push(instant.seconds);

    const articulation: IPreparedLinks<Link> | undefined =
      props.links === undefined || props.links.length === 0
        ? undefined
        : prepareEntityLinks(node, props.plan.entity, props.links);
    const times: number[] = [];
    const root: ITransformKeys = { node, positions: [], rotations: [] };
    let previous: number = -Infinity;
    filmTimes.sort((a, b) => a - b);
    for (const [at, seconds] of filmTimes.entries()) {
      if (seconds === filmTimes[at - 1]) continue;
      const local: number = seconds - window.from;
      if (local <= previous)
        throw new RangeError(
          "The shot clock cannot represent distinct entity keys.",
        );
      previous = local;
      const pose: IAutoMovieMotionPose<Link> = plan.pose(seconds);
      times.push(local);
      appendEntityFrame(root, pose.root);
      if (articulation !== undefined) {
        // The placement cancels in parent-local coordinates. Solve in the
        // entity frame to keep a distant world origin out of the subtraction.
        const frames: Readonly<Record<Link, IAutoMovieRigidTransform>> =
          articulation.rig.pose({ ...pose, root: ENTITY_ORIGIN }).links;
        for (const keys of articulation.tracks) {
          const frame: IAutoMovieRigidTransform = frames[keys.link];
          appendEntityFrame(
            keys,
            keys.parent === null
              ? frame
              : relativeTransform(frames[keys.parent], frame),
          );
        }
      }
    }

    return {
      id,
      name: props.name ?? null,
      duration,
      loop: false,
      tracks: [root, ...(articulation?.tracks ?? [])].flatMap((keys) =>
        entityTracks(keys, times),
      ),
    };
  }

  /**
   * Lower admitted imported node tracks into clinical keyframes at the sorted
   * union of source key times. Every mapped node needs a rotation track; only
   * hips translation is supported, all tracks share step, linear or
   * cubic-spline interpolation, and unsupported/missing/duplicate content
   * throws. Key orientations are retained within clinical inversion tolerance;
   * inter-key linear clinical interpolation generally differs from quaternion
   * slerp. A cubic-spline clip gains linear keyframes between its keys until
   * the lowered motion stays within the props' tolerance of the glTF cubic
   * Hermite source at every reference sample.
   */
  export function importedNodeClipToAutoMovieMotion(
    props: IAutoMovieImportedNodeMotionProps,
  ): IAutoMovieMotion {
    return importedNodeClipToMotion(props);
  }

  /**
   * Concatenate nonempty admitted same-skeleton clips in seconds. Durations
   * must be finite and positive; later time-zero seam frames transfer their
   * easing to the retained previous endpoint. Pose and expression values remain
   * borrowed.
   */
  export function sequenceMotion(
    id: string,
    parts: IAutoMovieMotion[],
    loop: boolean = false,
  ): IAutoMovieMotion {
    if (parts.length === 0) throw new Error("sequence parts must not be empty");

    const skeleton: string = parts[0]!.skeleton;
    for (const part of parts) {
      if (part.skeleton !== skeleton)
        throw new Error("sequence part skeletons must match");
      if (part.duration <= 0)
        throw new Error("sequence part duration must be positive");
    }

    const keyframes: IAutoMovieKeyframe[] = [];
    let offset: number = 0;
    for (let p: number = 0; p < parts.length; ++p) {
      const part: IAutoMovieMotion = parts[p]!;
      for (const k of part.keyframes) {
        if (p > 0 && k.time === 0) {
          // the kept seam keyframe carries the incoming part's first-segment
          // easing, sampleMotion eases each segment from its start (#1012)
          const seam: IAutoMovieKeyframe = keyframes[keyframes.length - 1]!;
          keyframes[keyframes.length - 1] = {
            ...seam,
            easing: k.easing,
            bezier: k.bezier,
          };
          continue;
        }
        keyframes.push({ ...k, time: k.time + offset });
      }
      offset += part.duration;
    }
    // A concatenation keeps a stride clock only when every part carries the
    // SAME cycle and each part spans whole cycles, then the phase runs
    // continuously across the seams (`phase(t) = (phaseAt + t) % period` holds
    // for the whole sequence). Any mismatch or partial cycle breaks the clock,
    // so it is honestly dropped rather than approximated.
    const first: IAutoMovieGaitCycle | null = parts[0]!.gaitCycle ?? null;
    const continuous: boolean =
      first !== null &&
      parts.every(
        (part: IAutoMovieMotion): boolean =>
          (part.gaitCycle ?? null) !== null &&
          part.gaitCycle!.period === first.period &&
          part.gaitCycle!.phaseAt === first.phaseAt &&
          Math.abs(
            part.duration / first.period -
              Math.round(part.duration / first.period),
          ) < 1e-9,
      );

    return {
      id,
      skeleton,
      duration: offset,
      loop,
      keyframes,
      gaitCycle: continuous ? first : null,
    };
  }

  /**
   * Build a non-looping rest-to-arm-pose clip that reaches its supplied
   * clinical pose halfway through a positive second duration, then holds. The
   * endpoint pose is borrowed; the empty rest pose is local.
   */
  export function createActorExtendClip(
    id: string,
    skeleton: string,
    pose: IAutoMoviePose,
    duration: number,
  ): IAutoMovieMotion {
    const rest: IAutoMoviePose = { skeleton, root: null, joints: [] };
    function key(time: number, p: IAutoMoviePose): IAutoMovieKeyframe {
      return {
        time,
        pose: p,
        expression: null,
        easing: "easeInOut",
        bezier: null,
      };
    }
    return {
      id,
      skeleton,
      duration,
      loop: false,
      keyframes: [key(0, rest), key(duration * 0.5, pose), key(duration, pose)],
    };
  }

  /**
   * Build a non-looping rest-to-strike-to-rest clip with a 40% peak over a
   * positive second duration. The supplied clinical strike pose is borrowed and
   * the empty rest pose is shared only within this clip.
   */
  export function createActorJabClip(
    id: string,
    skeleton: string,
    pose: IAutoMoviePose,
    duration: number,
  ): IAutoMovieMotion {
    const rest: IAutoMoviePose = { skeleton, root: null, joints: [] };
    function key(
      time: number,
      p: IAutoMoviePose,
      easing: IAutoMovieKeyframe["easing"],
    ): IAutoMovieKeyframe {
      return {
        time,
        pose: p,
        expression: null,
        easing,
        bezier: null,
      };
    }
    return {
      id,
      skeleton,
      duration,
      loop: false,
      keyframes: [
        key(0, rest, "easeIn"),
        key(duration * 0.4, pose, "easeOut"),
        key(duration, rest, "easeInOut"),
      ],
    };
  }

  /**
   * Bake a moving arm goal with an easeInOut extension over the first half of a
   * positive second duration, then hold its sampled solved articulation. An
   * unresolved target sample returns null.
   */
  export function createDynamicActorExtendClip(
    props: IAutoMovieCreateDynamicActorExtendClip.IProps,
  ): IAutoMovieMotion | null {
    const extendedAt: number = props.duration * 0.5;
    return AutoMovieEngineMotionClip.createDynamicActorPoseClip({
      ...props,
      landmarks: [extendedAt],
      poseAt: (time: number): IAutoMoviePose | null => {
        const pose: IAutoMoviePose | null = props.poseAt(time);
        if (pose === null) return null;
        const weight: number =
          time >= extendedAt
            ? 1
            : AutoMovieEngineMotionSampling.ease(
                "easeInOut",
                time / extendedAt,
              );
        return actorWeightedArmPose(props.skeleton, pose, weight);
      },
    });
  }

  /**
   * Bake a moving strike goal with an easeIn envelope to the 40% peak and
   * easeOut retraction over the remaining positive second duration. An
   * unresolved target sample returns null.
   */
  export function createDynamicActorJabClip(
    props: IAutoMovieCreateDynamicActorJabClip.IProps,
  ): IAutoMovieMotion | null {
    const peakAt: number = props.duration * 0.4;
    return AutoMovieEngineMotionClip.createDynamicActorPoseClip({
      ...props,
      landmarks: [peakAt],
      poseAt: (time: number): IAutoMoviePose | null => {
        const pose: IAutoMoviePose | null = props.poseAt(time);
        if (pose === null) return null;
        const weight: number =
          time <= peakAt
            ? AutoMovieEngineMotionSampling.ease("easeIn", time / peakAt)
            : 1 -
              AutoMovieEngineMotionSampling.ease(
                "easeOut",
                (time - peakAt) / (props.duration - peakAt),
              );
        return actorWeightedArmPose(props.skeleton, pose, weight);
      },
    });
  }

  /**
   * Bake a live pose callback at 24 Hz plus exact caller landmarks over a
   * positive second duration. Return null if any callback sample cannot
   * resolve; successful samples form a non-looping linear clinical-pose clip.
   */
  export function createDynamicActorPoseClip(
    props: IAutoMovieCreateDynamicActorPoseClip.IProps,
  ): IAutoMovieMotion | null {
    const keyframes: IAutoMovieKeyframe[] = [];
    for (const time of boneTargetTimes(props.duration, props.landmarks)) {
      const pose: IAutoMoviePose | null = props.poseAt(time);
      if (pose === null) return null;
      keyframes.push({
        time,
        pose,
        expression: null,
        easing: "linear",
        bezier: null,
      });
    }
    return {
      id: props.id,
      skeleton: props.skeleton,
      duration: props.duration,
      loop: false,
      keyframes,
    };
  }

  /**
   * Arrange admitted clips on one actor's shot clock in stable start order.
   * Keyframes shift by placement start, gaps hold the previous tail, and
   * coincident or overlapping later frames are dropped rather than layered;
   * empty placements return an empty zero-duration clip.
   */
  export function arrangeMotion(
    id: string,
    placements: IAutoMoviePlacement[],
  ): IAutoMovieMotion {
    for (const placement of placements) {
      if (placement.start < 0)
        throw new Error("motion placement start must be non-negative");
      if (placement.motion.keyframes.length === 0)
        throw new Error(
          `motion placement "${placement.motion.id}" must have keyframes`,
        );
      if (placement.motion.duration <= 0)
        throw new Error(
          `motion placement "${placement.motion.id}" duration must be positive`,
        );
    }

    const sorted: IAutoMoviePlacement[] = [...placements].sort(
      (a: IAutoMoviePlacement, b: IAutoMoviePlacement): number =>
        a.start - b.start,
    );
    const keyframes: IAutoMovieKeyframe[] = [];
    function push(k: IAutoMovieKeyframe): void {
      const last: IAutoMovieKeyframe | undefined =
        keyframes[keyframes.length - 1];
      if (last !== undefined && k.time <= last.time) return; // keep strictly increasing
      keyframes.push(k);
    }

    for (let i: number = 0; i < sorted.length; ++i) {
      const p: IAutoMoviePlacement = sorted[i]!;
      const shifted: IAutoMovieKeyframe[] = p.motion.keyframes.map(
        (k: IAutoMovieKeyframe): IAutoMovieKeyframe => ({
          ...k,
          time: k.time + p.start,
        }),
      );
      for (const k of shifted) push(k);

      const end: number = p.start + p.motion.duration;
      const next: IAutoMoviePlacement | undefined = sorted[i + 1];
      if (next !== undefined && next.start > end) {
        // hold this clip's final pose until the next clip begins
        const tail: IAutoMovieKeyframe = shifted[shifted.length - 1]!;
        push({ ...tail, time: next.start });
      }
    }

    // The composite's stride clock: the timeline ends inside (or holding) its
    // LAST placement, which is exactly where the beat-end handoff samples, so
    // the composite carries that placement's gait cycle, phase-shifted by its
    // start (`phaseAt' = (phaseAt - start) mod period`), and none when the last
    // placement carries no cycle (the actor is not striding at the end). A
    // mid-timeline cycle followed by a cycle-less action is deliberately NOT
    // carried. The end state is what the handoff resumes.
    const last: IAutoMoviePlacement | undefined = sorted[sorted.length - 1];
    const lastCycle: NonNullable<IAutoMovieMotion["gaitCycle"]> | null =
      last?.motion.gaitCycle ?? null;
    const gaitCycle: NonNullable<IAutoMovieMotion["gaitCycle"]> | null =
      lastCycle === null
        ? null
        : {
            period: lastCycle.period,
            phaseAt: AutoMovieEngineMath.addPositiveModulo(
              lastCycle.phaseAt,
              -last!.start,
              lastCycle.period,
            ),
          };

    return {
      id,
      skeleton: sorted[0]?.motion.skeleton ?? "",
      duration: keyframes.length ? keyframes[keyframes.length - 1]!.time : 0,
      loop: false,
      keyframes,
      gaitCycle,
    };
  }

  /**
   * Synthesize each uniquely named profile gait into a clip targeting the
   * supplied skeleton id, keyed by the exact gait name; absent gaits yield an
   * empty object. This assigns clinical controls and identity without
   * inspecting body geometry.
   */
  export function bindProfileGaits(
    profile: IAutoMovieProfile,
    skeleton: string,
    samples: number,
  ): Record<string, IAutoMovieMotion> {
    const gaits: IAutoMovieGait[] = profile.gaits ?? [];
    assertUniqueProfileGaitNames(gaits);
    const clips: Record<string, IAutoMovieMotion> = {};
    for (const gait of gaits)
      Object.defineProperty(clips, gait.name, {
        value: AutoMovieEngineMotionClip.gaitMotion(
          `${profile.id}:${gait.name}`,
          skeleton,
          gait,
          samples,
        ),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    return clips;
  }

  /**
   * Bake one declarative gait cycle into samples+1 evenly timed clinical poses,
   * including a closing copy of cycle phase. Optional phase is seconds into the
   * cycle; gaitCycle records the wrapped seed, and rig-specific ROM validation
   * remains the consumer's responsibility.
   */
  export function gaitMotion(
    id: string,
    skeleton: string,
    gait: IAutoMovieGait,
    samples: number,
    phase: number = 0,
  ): IAutoMovieMotion {
    if (samples < 1) throw new Error("gait samples must be a positive integer");
    if (gait.period <= 0) throw new Error("gait period must be positive");
    assertUniqueGaitAxes(gait.limbs);
    const phaseAt: number = AutoMovieEngineMath.positiveModulo(
      phase,
      gait.period,
    );
    const keyframes: IAutoMovieKeyframe[] = [];
    for (let i: number = 0; i <= samples; ++i) {
      const time: number = (i / samples) * gait.period;
      const sampleTime: number = AutoMovieEngineMath.addPositiveModulo(
        phaseAt,
        time,
        gait.period,
      );
      keyframes.push({
        time,
        pose: {
          skeleton,
          root: gaitRoot(gait, sampleTime),
          joints: gaitJoints(gait.limbs, sampleTime, gait.period),
        },
        expression: null,
        easing: "linear",
        bezier: null,
      });
    }
    return {
      id,
      skeleton,
      duration: gait.period,
      loop: true,
      keyframes,
      // The bake IS one cycle; a phase-seeded bake starts mid-stride, so its
      // local t = 0 sits at `phase` within the cycle: phase(t) = (phase + t) %
      // period, and the NEXT beat's end-state records the true stride position.
      gaitCycle: {
        period: gait.period,
        phaseAt,
      },
    };
  }

  /**
   * Bake a supported generic gesture or jump over the requested duration using
   * engine-authored clinical stops; targeted strike and unknown kinds return
   * null. Angles fit the default humanoid ROM, while custom rig admission
   * belongs to validateMotion. The caller supplies finite positive duration.
   */
  export function gestureMotion(
    id: string,
    skeleton: string,
    kind: string,
    duration: number,
  ): IAutoMovieMotion | null {
    if (kind === "jump") {
      const keyframes: IAutoMovieKeyframe[] = JUMP_STOPS.map(
        ([fraction, rootY, legFlex]: [
          number,
          number,
          number,
        ]): IAutoMovieKeyframe => ({
          time: fraction * duration,
          pose: jumpPose(skeleton, rootY, legFlex),
          expression: null,
          easing: "easeInOut",
          bezier: null,
        }),
      );
      return { id, skeleton, duration, loop: false, keyframes };
    }
    if (!GENERIC_GESTURE.includes(kind)) return null;
    const shape: [number, IAutoMovieJointPose[]][] =
      GESTURE_SHAPES[kind as AutoMovieGenericGesture];
    const keyframes: IAutoMovieKeyframe[] = shape.map(
      ([fraction, joints]: [
        number,
        IAutoMovieJointPose[],
      ]): IAutoMovieKeyframe => {
        const pose: IAutoMoviePose = {
          skeleton,
          root: null,
          joints: joints.map(
            (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({ ...joint }),
          ),
        };
        return {
          time: fraction * duration,
          pose,
          expression: null,
          easing: "easeInOut",
          bezier: null,
        };
      },
    );
    return { id, skeleton, duration, loop: false, keyframes };
  }

  /**
   * Hold the supplied pose for a finite positive duration in seconds,
   * retargeting only its skeleton identity; two linear keyframes carry shallow
   * pose copies with shared nested root/joint records and no expression.
   */
  export function holdMotion(
    id: string,
    skeleton: string,
    pose: IAutoMoviePose,
    duration: number,
  ): IAutoMovieMotion {
    if (duration <= 0) throw new Error("hold duration must be positive");

    function frame(time: number): IAutoMovieKeyframe {
      return {
        time,
        pose: { ...pose, skeleton },
        expression: null,
        easing: "linear",
        bezier: null,
      };
    }
    return {
      id,
      skeleton,
      duration,
      loop: false,
      keyframes: [frame(0), frame(duration)],
    };
  }

  /**
   * Bake a three-stop rest/flinch/rest reaction over positive seconds, using
   * the impact recoil clamped to the supplied rig. Peak defaults to min(0.16,
   * duration*0.4); neutral axes stay null even when a custom ROM excludes
   * numeric zero.
   */
  export function reactMotion(
    id: string,
    skeleton: IAutoMovieSkeleton,
    push: IAutoMovieRecoilPush,
    chain: AutoMovieHumanoidBone[],
    duration: number,
    // The default peak scales down for a quick flinch: a fixed 0.16 s would
    // reject every legitimate sub-0.16 s duration outright (peak >= duration),
    // while durations >= 0.4 s keep the exact 0.16 s snap.
    peak: number = Math.min(0.16, duration * 0.4),
  ): IAutoMovieMotion {
    if (duration <= 0) throw new Error("react duration must be positive");
    if (peak <= 0) throw new Error("react peak must be positive");
    if (peak >= duration)
      throw new Error("react peak must be before react duration");

    const neutral: IAutoMovieJointPose[] = chain.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => ({
        bone,
        flexion: null,
        abduction: null,
        twist: null,
      }),
    );
    const rest: IAutoMoviePose = {
      skeleton: skeleton.id,
      root: null,
      joints: neutral,
    };
    const flinch: IAutoMoviePose = AutoMovieEnginePhysics.impactRecoil(push, chain, skeleton);
    function key(
      time: number,
      pose: IAutoMoviePose,
      easing: IAutoMovieKeyframe["easing"],
    ): IAutoMovieKeyframe {
      return {
        time,
        pose,
        expression: null,
        easing,
        bezier: null,
      };
    }
    return {
      id,
      skeleton: skeleton.id,
      duration,
      loop: false,
      keyframes: [
        key(0, rest, "easeOut"),
        key(peak, flinch, "easeOut"),
        key(duration, rest, "easeInOut"),
      ],
    };
  }

  /** A clip whose root travel is split off. */
  export interface IExtractRoot {
    /** The clip. */
    clip: IAutoMovieClip;

    /** The node that travels. */
    node: string;

    /** The translation axes moved to the root track; `["x", "z"]` absent. */
    translation?: readonly ("x" | "y" | "z")[];

    /** Whether the turn about +Y is moved too; true when absent. */
    yaw?: boolean;

    /** Whether the in-place clip's ends are joined for looping; false absent. */
    loop?: boolean;

    /** The frame travel is measured from; the first key's when absent. */
    reference?: IAutoMovieRigidTransform;
  }

  /** An in-place clip and the travel taken from it. */
  export interface IExtractedRoot {
    /** The clip without its travel. */
    clip: IAutoMovieClip;

    /** The travel, on the same node and key times. */
    root: IAutoMovieClip;

    /** The travel over the whole clip, metres and a turn. */
    travel: IAutoMovieRigidTransform;
  }

  /** Why an extraction is refused. */
  export type ExtractRootRefusal = "node" | "track";

  /**
   * Splits an imported clip into its travel and the motion in place.
   *
   * The two compose to the source. Use it to loop a walk or to drive its travel
   * by a trajectory.
   *
   * Skill and seed change nothing here.
   *
   * Follows ozz-animation 744eb9d, `src/animation/offline/motion_extractor.cc`,
   * MIT.
   *
   * @param props The clip, the node and what is moved.
   * @returns Both clips, or a refusal: `node` (axis `node`) absent from the
   *   clip: name one it moves; `track` (axis `node`) with no translation or
   *   rotation key: bake one.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function extractRoot(
    props: IExtractRoot,
  ):
    | IAutoMovieEnginePrepared<IExtractedRoot>
    | IAutoMovieEngineRefusal<ExtractRootRefusal> {
    return pendingKernel("AutoMovieEngineMotionClip.extractRoot", [props]);
  }
}

/*
 * Wrap a cycle position into `[0, 1)`.
 */
function wrap01(x: number): number {
  return AutoMovieEngineMath.positiveModulo(x, 1);
}

function gaitPhaseEase(
  curve: IAutoMovieGaitLimb["stanceEasing"],
  bezier: IAutoMovieGaitLimb["stanceBezier"],
  t: number,
): number {
  return curve === "cubicBezier" && bezier !== undefined && bezier !== null
    ? AutoMovieEngineMotionSampling.cubicBezierEasing(
        [bezier.x1, bezier.y1, bezier.x2, bezier.y2],
        t,
      )
    : AutoMovieEngineMotionSampling.ease(curve ?? "linear", t);
}

const DEFAULT_SAMPLE_RATE: number = 24;

/*
 * The bake grid and the indices of its branch samples.
 */
interface IReferenceGrid {
  /*
   * Ascending clip seconds.
   */
  times: number[];

  /*
   * Indices of the motion's keyframe times on the grid, ascending.
   */
  branches: number[];
}

/*
 * The bake grid with the motion's keyframe times inside the clip merged in.
 * A keyframe is where the clinical path changes easing, the branch time the
 * reduction must keep; the uniform grid alone would cut its corner.
 */
function referenceGrid(
  motion: IAutoMovieMotion,
  sampleRate: number,
): IReferenceGrid {
  const branchTimes: number[] = motion.keyframes
    .map((frame: IAutoMovieKeyframe): number => frame.time)
    .filter((time: number): boolean => time > 0 && time < motion.duration);
  const times: number[] = ascending([
    ...AutoMovieEngineMotionSampling.sampleTimes(motion.duration, sampleRate),
    ...branchTimes,
  ]);
  const branches: number[] = [];
  times.forEach((time: number, index: number): void => {
    if (branchTimes.includes(time)) branches.push(index);
  });
  return { times, branches };
}

/*
 * Keep only the samples one baked track needs to stay within its channel's
 * bound at every grid sample. A rotation is measured by geodesic angle against
 * the slerp playback uses, a translation by distance against linear
 * interpolation; both are the sampler's own interpolants, so the bound is what
 * playback shows at the grid times.
 */
function reduceTrack(
  track: IAutoMovieTrack,
  branches: readonly number[],
  tolerance: IAutoMovieMotionKeyTolerance,
): IAutoMovieTrack {
  const { times, values }: IAutoMovieTrack = track;
  const rotation: boolean = AutoMovieEngineResolve.channelIsRotation(
    track.channel,
  );
  const width: number = rotation ? 4 : 3;
  function at(index: number): number[] {
    return values.slice(width * index, width * index + width);
  }
  const knots: number[] = selectMotionKnots(
    times.length,
    branches,
    (from: number, to: number): selectMotionKnots.ISegment => {
      const left: number[] = at(from);
      const right: number[] = at(to);
      const start: number = times[from]!;
      const span: number = times[to]! - start;
      return (sample: number): number => {
        const u: number = (times[sample]! - start) / span;
        const source: number[] = at(sample);
        return rotation
          ? geodesicDegrees(slerpChannelValues(left, right, u), source) /
              tolerance.rotation
          : transformDistance(lerpChannelValues(left, right, u), source) /
              tolerance.translation;
      };
    },
  );
  return {
    ...track,
    times: knots.map((index: number): number => times[index]!),
    values: knots.flatMap((index: number): number[] => at(index)),
  };
}

/*
 * The shortest angle between two XYZW rotations, degrees.
 */
function geodesicDegrees(a: readonly number[], b: readonly number[]): number {
  return (
    (AutoMovieEngineQuaternion.angle(
      { x: a[0]!, y: a[1]!, z: a[2]!, w: a[3]! },
      { x: b[0]!, y: b[1]!, z: b[2]!, w: b[3]! },
    ) *
      180) /
    Math.PI
  );
}

/*
 * The distance between two XYZ points, metres.
 */
function transformDistance(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
}

/*
 * The root node's translation or rotation track from the sampled root.
 */
function rootTrack(
  times: number[],
  samples: IAutoMoviePose[],
  path: "translation" | "rotation",
  prefix: string,
): IAutoMovieTrack {
  const values: number[] = [];
  for (const pose of samples) {
    if (path === "translation") {
      const t: IAutoMovieVector3 = pose.root?.translation ?? {
        x: 0,
        y: 0,
        z: 0,
      };
      values.push(t.x, t.y, t.z);
    } else {
      const r: IAutoMovieQuaternion =
        pose.root?.rotation ?? AutoMovieEngineQuaternion.identity();
      values.push(r.x, r.y, r.z, r.w);
    }
  }
  return {
    channel: {
      kind: "node",
      node: `${prefix}${AutoMovieEngineMotionRootNodeId}`,
      path,
    },
    times: [...times],
    values,
    interpolation: "linear",
  };
}

interface ITransformKeys {
  node: string;
  positions: number[];
  rotations: number[];
}

interface ILinkKeys<Link extends string> extends ITransformKeys {
  link: Link;
  parent: Link | null;
}

interface IPreparedLinks<Link extends string> {
  rig: IAutoMovieEntity.IPrepared<Link>;
  tracks: ILinkKeys<Link>[];
}

const ENTITY_ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/* Resolve author-declared node addresses and parent links once for the bake. */
function prepareEntityLinks<Link extends string>(
  placement: string,
  entity: IAutoMovieEntity<Link>,
  bindings: readonly IAutoMovieMotionToClip.IEntityLinkBinding<Link>[],
): IPreparedLinks<Link> {

  const root: Link | undefined = entity.rig.bones.find(
    (bone) => bone.parent === null,
  )?.bone;
  for (const [index, { link, node }] of bindings.entries()) {
    if (!entity.rig.bones.some((bone) => bone.bone === link))
      throw new RangeError(`Unknown entity clip link ${link}.`);
    if (
      bindings
        .slice(0, index)
        .some((earlier) => earlier.link === link || earlier.node.id === node.id)
    )
      throw new RangeError(
        `Duplicate entity clip link or joint node ${link} (${node.id}).`,
      );
    const scale: IAutoMovieVector3 = node.transform.scale;
    if (scale.x !== 1 || scale.y !== 1 || scale.z !== 1)
      throw new RangeError(
        `Entity clip joint node ${node.id} needs unit scale.`,
      );

  }

  const tracks: ILinkKeys<Link>[] = bindings.map(({ link, node }) => {
    const parent: Link | null | undefined =
      node.parent === null
        ? null
        : bindings.find((other) => other.node.id === node.parent)?.link;
    const rigParent: Link | null | undefined = entity.rig.bones.find(
      (bone) => bone.bone === link,
    )?.parent;
    if (
      parent === undefined ||
      (parent === null
        ? rigParent !== null && rigParent !== root
        : parent !== rigParent)
    )
      throw new RangeError(
        `Entity clip joint node ${node.id} needs its matching rig parent.`,
      );
    return {
      node: AutoMovieEngineResolve.placementChildNode(placement, node.id),
      link,
      parent,
      positions: [],
      rotations: [],
    };
  });
  return { rig: AutoMovieEngineEntity.prepare(entity), tracks };
}

function relativeTransform(
  parent: IAutoMovieRigidTransform,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    parent.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(frame.position, parent.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
  };
}

function appendEntityFrame(
  keys: ITransformKeys,
  frame: IAutoMovieRigidTransform,
): void {
  const { position, rotation } = frame;
  keys.positions.push(position.x, position.y, position.z);
  keys.rotations.push(rotation.x, rotation.y, rotation.z, rotation.w);
}

function entityTracks(
  keys: ITransformKeys,
  times: readonly number[],
): IAutoMovieTrack[] {
  return [
    {
      channel: { kind: "node", node: keys.node, path: "translation" },
      interpolation: "linear",
      times: [...times],
      values: keys.positions,
    },
    {
      channel: { kind: "node", node: keys.node, path: "rotation" },
      interpolation: "linear",
      times: [...times],
      values: keys.rotations,
    },
  ];
}

const BONE_TARGET_HZ: number = 24 as const;

function boneTargetTimes(
  duration: number,
  landmarks: readonly number[] = [],
): number[] {
  const count: number = Math.max(2, Math.ceil(duration * BONE_TARGET_HZ) + 1);
  return ascending([
    ...Array.from(
      { length: count },
      (_: unknown, index: number): number => (duration * index) / (count - 1),
    ),
    ...landmarks,
  ]);
}

/*
 * The distinct times, ascending.
 */
function ascending(times: readonly number[]): number[] {
  return [...times]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, at: number, sorted: readonly number[]): boolean =>
        at === 0 || time !== sorted[at - 1],
    );
}

function assertUniqueProfileGaitNames(gaits: readonly IAutoMovieGait[]): void {
  for (const [index, gait] of gaits.entries())
    if (
      gaits
        .slice(0, index)
        .some((earlier): boolean => earlier.name === gait.name)
    )
      throw new Error(`duplicate profile gait name ${gait.name}`);

}

function gaitRoot(
  gait: IAutoMovieGait,
  time: number,
): IAutoMovieTransform | null {
  if (gait.rootBob === undefined) return null;
  const rootBob: NonNullable<IAutoMovieGait["rootBob"]> = gait.rootBob;

  const cycle: number = wrap01(time / gait.period + rootBob.phase);
  return AutoMovieEngineTransform.of(
    {
      x: 0,
      y: rootBob.center + rootBob.amplitude * Math.sin(cycle * Math.PI * 2),
      z: 0,
    },
    AutoMovieEngineQuaternion.identity(),
  );
}

function gaitJoints(
  limbs: readonly IAutoMovieGaitLimb[],
  time: number,
  period: number,
): IAutoMovieJointPose[] {
  const joints: IAutoMovieJointPose[] = [];
  for (const limb of limbs) {
    let joint: IAutoMovieJointPose | undefined = joints.find(
      (candidate: IAutoMovieJointPose): boolean => candidate.bone === limb.bone,
    );
    if (joint === undefined) {
      joint = {
        bone: limb.bone,
        flexion: null,
        abduction: null,
        twist: null,
      };
      joints.push(joint);
    }
    joint[limb.axis ?? "flexion"] = AutoMovieEngineMotionClip.gaitLimbFlexion(
      limb,
      time,
      period,
    );
  }
  return joints;
}

function assertUniqueGaitAxes(limbs: readonly IAutoMovieGaitLimb[]): void {
  for (const [index, limb] of limbs.entries()) {
    const axis: NonNullable<IAutoMovieGaitLimb["axis"]> =
      limb.axis ?? "flexion";
    if (
      limbs
        .slice(0, index)
        .some(
          (earlier: IAutoMovieGaitLimb): boolean =>
            earlier.bone === limb.bone && (earlier.axis ?? "flexion") === axis,
        )
    )
      throw new Error(`duplicate gait row for ${limb.bone}.${axis}`);

  }
}

const GENERIC_GESTURE: readonly string[] = [
  "bow",
  "nod",
  "shake",
  "crouch",
  "kick",
  "stagger",
  "wave",
  "celebrate",
  "draw",
  "throw",
];

// A joint stop across the three articulation axes (unset axes stay null). The
// arm gestures are authored in **clinical** space (abduction 0 = arm down, 90 =
// horizontal, 180 = overhead: the same value raises either arm); the per-side
// rest-frame remap that fits it to a rig lives in the render, not these angles.
function gestureJoint(
  bone: AutoMovieHumanoidBone,
  axes: Partial<Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">>,
): IAutoMovieJointPose {
  return {
    bone,
    flexion: axes.flexion ?? null,
    abduction: axes.abduction ?? null,
    twist: axes.twist ?? null,
  };
}

/*
 * Each generic gesture as a list of `[fraction, joints]` stops over the beat:
 * every angle hand-kept inside the humanoid ROM (bow bends the spine forward, a
 * nod dips the head, a shake twists it, a crouch folds hips and knees). The
 * fractions are of the action's `duration`, so the same shape stretches to
 * whatever length the beat asks for.
 */
const GESTURE_SHAPES: Record<
  AutoMovieGenericGesture,
  [number, IAutoMovieJointPose[]][]
> = {
  bow: [
    [
      0,
      [
        gestureJoint("spine", { flexion: 0 }),
        gestureJoint("head", { flexion: 0 }),
      ],
    ],
    [
      0.35,
      [
        gestureJoint("spine", { flexion: 50 }),
        gestureJoint("head", { flexion: 15 }),
      ],
    ],
    [
      0.7,
      [
        gestureJoint("spine", { flexion: 50 }),
        gestureJoint("head", { flexion: 15 }),
      ],
    ],
    [
      1,
      [
        gestureJoint("spine", { flexion: 0 }),
        gestureJoint("head", { flexion: 0 }),
      ],
    ],
  ],
  nod: [
    [0, [gestureJoint("head", { flexion: 0 })]],
    [0.25, [gestureJoint("head", { flexion: 22 })]],
    [0.5, [gestureJoint("head", { flexion: 2 })]],
    [0.75, [gestureJoint("head", { flexion: 22 })]],
    [1, [gestureJoint("head", { flexion: 0 })]],
  ],
  shake: [
    [0, [gestureJoint("head", { twist: 0 })]],
    [0.25, [gestureJoint("head", { twist: 30 })]],
    [0.5, [gestureJoint("head", { twist: -30 })]],
    [0.75, [gestureJoint("head", { twist: 30 })]],
    [1, [gestureJoint("head", { twist: 0 })]],
  ],
  crouch: [
    [0, crouchPose(0)],
    [0.3, crouchPose(1)],
    [0.7, crouchPose(1)],
    [1, crouchPose(0)],
  ],
  // A front kick with the right leg: chamber the knee up, snap the shin out,
  // re-chamber, lower. Hip flexion raises the leg (no abduction, so no mirror
  // issue); the small spine extension counter-balances. All within humanoid
  // ROM (upperLeg flexion ≤120, knee ≤150, spine ≥−30).
  kick: [
    [0, []],
    [
      0.22,
      [
        gestureJoint("rightUpperLeg", { flexion: 55 }),
        gestureJoint("rightLowerLeg", { flexion: 75 }),
        gestureJoint("spine", { flexion: -6 }),
      ],
    ],
    [
      0.42,
      [
        gestureJoint("rightUpperLeg", { flexion: 68 }),
        gestureJoint("rightLowerLeg", { flexion: 6 }),
        gestureJoint("spine", { flexion: -8 }),
      ],
    ],
    [
      0.62,
      [
        gestureJoint("rightUpperLeg", { flexion: 52 }),
        gestureJoint("rightLowerLeg", { flexion: 72 }),
        gestureJoint("spine", { flexion: -5 }),
      ],
    ],
    [1, []],
  ],
  // A stagger: the trunk lurches off balance (spine bends and leans to one
  // side), a leg braces, then overcorrects the other way and settles (a
  // trunk/leg loss of balance, no arm abduction). All within humanoid ROM
  // (spine flexion ≤80/extension ≥−30, abduction ±35).
  stagger: [
    [0, []],
    [
      0.2,
      [
        gestureJoint("spine", { flexion: 18, abduction: 24 }),
        gestureJoint("rightUpperLeg", { flexion: 30 }),
        gestureJoint("rightLowerLeg", { flexion: 22 }),
      ],
    ],
    [
      0.5,
      [
        gestureJoint("spine", { flexion: 6, abduction: -20 }),
        gestureJoint("leftUpperLeg", { flexion: 24 }),
        gestureJoint("leftLowerLeg", { flexion: 16 }),
      ],
    ],
    [0.75, [gestureJoint("spine", { flexion: 8, abduction: 6 })]],
    [1, []],
  ],
  // A one-arm wave: raise the right arm (clinical +abduction, read up through
  // the rest frame) and swing the forearm side to side at the elbow, the idle
  // left arm resting down at the side (not left in the T-pose rest).
  wave: [
    [0, []],
    [0.15, wavePose(0)],
    [0.4, wavePose(55)],
    [0.65, wavePose(12)],
    [0.85, wavePose(55)],
    [1, []],
  ],
  // A two-arm celebration: both arms thrown up in a V and pumped. In clinical
  // space the raise is +abduction on both arms alike: no per-side mirror.
  celebrate: [
    [0, []],
    [0.22, celebratePose(1)],
    [0.45, celebratePose(1.1)],
    [0.7, celebratePose(1)],
    [1, []],
  ],
  // Draw a bow (right-handed): the left arm reaches forward to hold the bow
  // (clinical flexion raises it to the horizontal, elbow near-straight), the
  // right hand draws the string back to the cheek (shoulder abducted to
  // shoulder height, elbow folded hard) and holds, then the loose springs the
  // draw hand forward.
  draw: [
    [0, []],
    [0.3, drawPose()],
    [0.62, drawPose()],
    [
      0.82,
      [
        gestureJoint("leftUpperArm", { flexion: 86, abduction: 8 }),
        gestureJoint("rightUpperArm", { abduction: 70, flexion: 34 }),
        gestureJoint("rightLowerArm", { flexion: 30 }),
      ],
    ],
    [1, []],
  ],
  // An overhand throw (right-handed): the throwing arm cocks up-and-back with
  // the elbow loaded while the trunk coils away and the lead (left) arm points
  // out for aim; then the arm whips forward and down as the trunk uncoils and
  // the lead arm pulls in. A stylised sagittal throw, all inside the humanoid
  // ROM. Both arms are posed so the off arm never hangs in the T-pose rest.
  throw: [
    [0, []],
    [
      0.3,
      [
        gestureJoint("rightUpperArm", { abduction: 92, flexion: -46 }),
        gestureJoint("rightLowerArm", { flexion: 108 }),
        gestureJoint("leftUpperArm", { abduction: 18, flexion: 62 }),
        gestureJoint("leftLowerArm", { flexion: 16 }),
        gestureJoint("spine", { flexion: -8, twist: -22 }),
      ],
    ],
    [
      0.52,
      [
        gestureJoint("rightUpperArm", { abduction: 104, flexion: 60 }),
        gestureJoint("rightLowerArm", { flexion: 16 }),
        gestureJoint("leftUpperArm", { abduction: 24, flexion: -22 }),
        gestureJoint("leftLowerArm", { flexion: 24 }),
        gestureJoint("spine", { flexion: 16, twist: 16 }),
      ],
    ],
    [
      0.74,
      [
        gestureJoint("rightUpperArm", { abduction: 62, flexion: 30 }),
        gestureJoint("rightLowerArm", { flexion: 36 }),
        gestureJoint("leftUpperArm", { abduction: 20, flexion: -10 }),
        gestureJoint("spine", { flexion: 12, twist: 4 }),
      ],
    ],
    [1, []],
  ],
};

/*
 * Both arms thrown up in a V, scaled by `s` (a pump raises them higher). The
 * clinical abduction raises either arm alike, so both sides carry the same
 * positive angle (no per-side mirror).
 */
function celebratePose(s: number): IAutoMovieJointPose[] {
  return [
    gestureJoint("leftUpperArm", { abduction: 150 * s, flexion: 10 }),
    gestureJoint("rightUpperArm", { abduction: 150 * s, flexion: 10 }),
  ];
}

/*
 * The held draw stance: bow arm forward, string hand back at the cheek.
 */
function drawPose(): IAutoMovieJointPose[] {
  return [
    gestureJoint("leftUpperArm", { flexion: 88, abduction: 8 }),
    gestureJoint("leftLowerArm", { flexion: 8 }),
    gestureJoint("rightUpperArm", { abduction: 84, flexion: 24 }),
    gestureJoint("rightLowerArm", { flexion: 118 }),
    gestureJoint("head", { twist: 12 }),
  ];
}

/*
 * A raised right arm with the forearm at `fore`; the idle left arm hangs down.
 */
function wavePose(fore: number): IAutoMovieJointPose[] {
  return [
    gestureJoint("rightUpperArm", { abduction: 132, flexion: 6 }),
    gestureJoint("rightLowerArm", { flexion: fore }),
    gestureJoint("leftUpperArm", { abduction: 14 }),
  ];
}

function crouchPose(depth: number): IAutoMovieJointPose[] {
  return [
    gestureJoint("leftUpperLeg", { flexion: 55 * depth }),
    gestureJoint("rightUpperLeg", { flexion: 55 * depth }),
    gestureJoint("leftLowerLeg", { flexion: 65 * depth }),
    gestureJoint("rightLowerLeg", { flexion: 65 * depth }),
    gestureJoint("spine", { flexion: 15 * depth }),
  ];
}

/*
 * A **jump** as `[fraction, rootY, legFlex]` stops: the body coils (knees bend,
 * hips dip), pushes off, arcs up with the legs tucked, and absorbs the landing.
 * A whole-body verb, so unlike the postural gestures it carries **root**
 * translation (the ballistic rise on Y). Every leg angle stays inside the same
 * ROM the crouch uses, so no arm/abduction is involved and it needs no
 * left/right mirror.
 */
const JUMP_STOPS: [number, number, number][] = [
  [0, 0, 0], // rest
  [0.2, -0.05, 40], // coil: dip and bend
  [0.36, 0.03, 6], // push off: extend
  [0.58, 0.34, 24], // apex: peak, legs tucked
  [0.8, 0, 46], // land: absorb
  [1, 0, 0], // recover
];

/*
 * The pose at a jump stop: symmetric leg bend + a root risen to `rootY`.
 */
function jumpPose(
  skeleton: string,
  rootY: number,
  legFlex: number,
): IAutoMoviePose {
  const knee: number = Math.min(legFlex * 1.4, 62);
  return {
    skeleton,
    root: AutoMovieEngineTransform.of(
      { x: 0, y: rootY, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
    ),
    joints: [
      gestureJoint("leftUpperLeg", { flexion: legFlex }),
      gestureJoint("rightUpperLeg", { flexion: legFlex }),
      gestureJoint("leftLowerLeg", { flexion: knee }),
      gestureJoint("rightLowerLeg", { flexion: knee }),
      gestureJoint("spine", { flexion: legFlex * 0.12 }),
    ],
  };
}
