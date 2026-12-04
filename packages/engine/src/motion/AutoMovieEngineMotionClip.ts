import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieGait,
  IAutoMovieGaitLimb,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type AutoMovieInterpolation,
  type IAutoMovieClip,
  type IAutoMovieCreateDynamicActorExtendClip,
  type IAutoMovieCreateDynamicActorJabClip,
  type IAutoMovieCreateDynamicActorPoseClip,
  type IAutoMovieEntity,
  type IAutoMovieGaitCycle,
  type IAutoMovieImportedNodeBoneMapping,
  type IAutoMovieImportedNodeMotionProps,
  type IAutoMovieMotionClipBridge,
  type IAutoMovieMotionKeyTolerance,
  type IAutoMovieMotionPose,
  type IAutoMovieMotionPreparationSuccess,
  type IAutoMovieMotionToClip,
  type IAutoMovieNode,
  type IAutoMoviePlacement,
  type IAutoMovieProfile,
  type IAutoMovieRecoilPush,
  type IAutoMovieResolvedJointAngles,
  type IAutoMovieRestFrame,
  type IAutoMovieRigidTransform,
  type IAutoMovieSampledChannel,
  type IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieEngineEntity } from "../entity/AutoMovieEngineEntity";
import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineHumanoidJointAxes } from "../kinematics/AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsJointRotation } from "../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineRigidTransform } from "../math/AutoMovieEngineRigidTransform";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { prepareActorWeightedArmPose } from "../perform/internal/prepareActorWeightedArmPose";
import { AutoMovieEnginePhysics } from "../physics/AutoMovieEnginePhysics";
import { AutoMovieEngineMotionRootNodeId } from "../resolve/AutoMovieEngineMotionRootNodeId";
import { AutoMovieEngineResolve } from "../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";
import {
  prepareLerpChannelValues,
} from "../internal/animation-channels/lerpChannelValues";
import { prepareSlerpChannelValues } from "../internal/animation-channels/prepareSlerpChannelValues";
import { AutoMovieEngineHumanoidRestFrame } from "../rom/AutoMovieEngineHumanoidRestFrame";
import { AutoMovieEngineRomTolerance } from "../rom/AutoMovieEngineRomTolerance";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import {
  type MotionKnotSegment,
  selectMotionKnots,
} from "../internal/keyframes/selectMotionKnots";

/** Public operations for Auto Movie Engine Motion Clip. */
export namespace AutoMovieEngineMotionClip {
  /**
   * Prepare one gait row's clinical-axis angle in degrees by cycle time in
   * seconds. Stance sweeps +amplitude to -amplitude, swing returns, phase offsets
   * the wrapped cycle and neutral shifts both halves; optional easing shapes each
   * half.
   */
  export function prepareGaitLimbFlexion(
    limb: IAutoMovieGaitLimb,
    period: number,
  ): (t: number) => number {
    if (period <= 0) throw new Error("gait period must be positive");
    if (limb.duty <= 0) throw new Error("gait limb duty must be in (0, 1)");
    if (limb.duty >= 1) throw new Error("gait limb duty must be in (0, 1)");

    const { duty, phase, amplitude }: IAutoMovieGaitLimb = limb;
    const neutral: number = limb.neutral ?? 0;
    const swinging: number = 1 - duty;
    const stance: (u: number) => number = prepareGaitPhaseEase(
      limb.stanceEasing,
      limb.stanceBezier,
    );
    const swing: (u: number) => number = prepareGaitPhaseEase(
      limb.swingEasing,
      limb.swingBezier,
    );
    return (t: number): number => {
      const u: number = wrap01(t / period + phase);
      return (
        neutral +
        (u < duty
          ? amplitude * (1 - 2 * stance(u / duty))
          : -amplitude + 2 * amplitude * swing((u - duty) / swinging))
      );
    };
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

    // Each skeleton bone in declaration order and whether the keys articulate
    // it: a key's bone resolves to its first record where the key enters.
    const entries: IClipBone[] = skeleton.bones.map(
      (bone: IAutoMovieBone): IClipBone => ({ bone, articulated: false }),
    );
    // The first entry of each bone, by the bone's index.
    const entryOf: (IClipBone | undefined)[] = [];
    for (const each of entries) {
      const index: number = AutoMovieEngineBoneIndex[each.bone.bone];
      if (entryOf[index] === undefined) entryOf[index] = each;
    }
    let hasRoot: boolean = false;
    for (const frame of motion.keyframes) {
      for (const joint of frame.pose.joints) {
        const entry: IClipBone | undefined =
          entryOf[AutoMovieEngineBoneIndex[joint.bone]];
        if (entry === undefined)
          throw new Error(
            `motionToClip motion "${motion.id}" articulates bone "${joint.bone}" that skeleton "${skeleton.id}" does not have`,
          );
        entry.articulated = true;
      }
      if (frame.pose.root !== null) hasRoot = true;
    }
    const tracked: readonly IAutoMovieBone[] = entries
      .filter(({ articulated }: IClipBone): boolean => articulated)
      .map(({ bone }: IClipBone): IAutoMovieBone => bone);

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
            times: AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
              0,
              motion.duration,
              sampleRate,
            ),
            branches: [],
          }
        : referenceGrid(motion, sampleRate);
    const times: number[] = grid.times;
    const samples: IAutoMoviePose[] = times.map(
      AutoMovieEngineMotionSampling.prepareSamplePose(motion),
    );
    // Each sample's first record of every tracked bone, in the tracked order:
    // a sampled pose's bones resolve where the sample enters.
    const trackedAt: number[] = tracked.map(
      (bone: IAutoMovieBone): number => AutoMovieEngineBoneIndex[bone.bone],
    );
    const posed: readonly (IAutoMovieJointPose | undefined)[][] = samples.map(
      ({ joints }: IAutoMoviePose): (IAutoMovieJointPose | undefined)[] => {
        const first: (IAutoMovieJointPose | undefined)[] = [];
        for (const joint of joints) {
          const index: number = AutoMovieEngineBoneIndex[joint.bone];
          if (first[index] === undefined) first[index] = joint;
        }
        return trackedAt.map(
          (index: number): IAutoMovieJointPose | undefined => first[index],
        );
      },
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
    for (const [index, bone] of tracked.entries()) {
      const compose: (joint: IAutoMovieJointPose) => IAutoMovieQuaternion =
        AutoMovieEngineKinematics.prepareJointToQuaternion(
          jointAxes[bone.bone],
          props.restFrames?.[bone.bone],
        );
      const values: number[] = [];
      for (const joints of posed) {
        const joint: IAutoMovieJointPose | undefined = joints[index];
        const articulation: IAutoMovieQuaternion =
          joint === undefined
            ? AutoMovieEngineQuaternion.identity()
            : compose(joint);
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
    const duration: number = window.end - window.start;
    if (!(duration > 0 && duration < Infinity))
      throw new RangeError(
        "The entity clip needs a finite positive shot window.",
      );
    const start: number = Math.max(window.start, plan.start);
    const end: number = Math.min(window.end, plan.end);
    if (!(start <= end))
      throw new RangeError("The entity plan must overlap its shot window.");
    if (sampleRate !== null && !(sampleRate > 0 && sampleRate < Infinity))
      throw new RangeError(
        "The entity clip needs a finite positive sample rate.",
      );

    const articulation: IPreparedLinks<Link> | undefined =
      props.links === undefined || props.links.length === 0
        ? undefined
        : prepareEntityLinks(node, props.plan.entity, props.links);
    const filmTimes: number[] = (
      sampleRate === null
        ? [start, end]
        : AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
            start,
            end,
            sampleRate,
          )
    ).slice();
    // The end is a key already, and equal keys are written once below.
    for (const instant of plan.instants)
      if (start <= instant.time && instant.time < end)
        filmTimes.push(instant.time);

    const samples: number[] = ascending(filmTimes);
    const times: number[] = [];
    let previous: number = -Infinity;
    for (const film of samples) {
      const local: number = film - window.start;
      if (local <= previous)
        throw new RangeError(
          "The shot clock cannot represent distinct entity keys.",
        );
      previous = local;
      times.push(local);
    }
    const root: ITransformKeys = { node, positions: [], rotations: [] };
    for (const film of samples) {
      const pose: IAutoMovieMotionPose<Link> = plan.pose(film);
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
              : prepareRelativeTransform(frames[keys.parent])(frame),
          );
        }
      }
    }

    return {
      id,
      name: props.name ?? null,
      duration,
      loop: "none",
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
    if (props.mapping.length === 0)
      throw new Error(
        "imported motion requires an explicit node-to-bone mapping",
      );

    const sourceBones: readonly IAutoMovieSkeleton["bones"][number][] =
      props.sourceSkeleton.bones;
    for (const [index, bone] of sourceBones.entries()) {
      if (
        sourceBones
          .slice(0, index)
          .some((other): boolean => other.bone === bone.bone)
      )
        throw new Error(
          `imported motion source skeleton repeats bone "${bone.bone}"`,
        );
      prepareUnitQuaternion(`${bone.bone} rest`)(
        [
          bone.rest.rotation.x,
          bone.rest.rotation.y,
          bone.rest.rotation.z,
          bone.rest.rotation.w,
        ],
        0,
      );
    }
    // Each mapped bone's source record, resolved where the mapping enters.
    const sources: IAutoMovieSkeleton["bones"][number][] = [];
    for (const [index, entry] of props.mapping.entries()) {
      const earlier: readonly IAutoMovieImportedNodeBoneMapping[] =
        props.mapping.slice(0, index);
      if (earlier.some((other): boolean => other.node === entry.node))
        throw new Error(`imported motion mapping repeats node "${entry.node}"`);
      if (earlier.some((other): boolean => other.bone === entry.bone))
        throw new Error(`imported motion mapping repeats bone "${entry.bone}"`);
      const source: IAutoMovieSkeleton["bones"][number] | undefined =
        sourceBones.find((bone): boolean => bone.bone === entry.bone);
      if (source === undefined)
        throw new Error(
          `imported motion mapping bone "${entry.bone}" is absent from source skeleton "${props.sourceSkeleton.id}"`,
        );
      sources.push(source);
    }

    // Each mapped node's tracks, by their position in the clip.
    const rotations: (number | undefined)[] = [];
    const translations: (number | undefined)[] = [];
    let interpolation: AutoMovieInterpolation | null = null;
    for (const [position, track] of props.clip.tracks.entries()) {
      if (track.channel.kind !== "node")
        throw new Error("imported humanoid motion supports only node channels");
      const key: string = AutoMovieEngineResolve.channelKey(track.channel);
      const { node } = track.channel;
      const mapped: number = props.mapping.findIndex(
        (entry: IAutoMovieImportedNodeBoneMapping): boolean => entry.node === node,
      );
      const placed: (number | undefined)[] =
        track.channel.path === "translation"
          ? translations
          : track.channel.path === "rotation"
            ? rotations
            : [];
      if (placed[mapped] !== undefined)
        throw new Error(`imported motion repeats channel "${key}"`);
      const bone: AutoMovieHumanoidBone | undefined = props.mapping[mapped]?.bone;
      if (bone === undefined)
        throw new Error(
          `imported motion node "${track.channel.node}" has no explicit bone mapping`,
        );
      if (track.channel.path === "scale" || track.channel.path === "weights")
        throw new Error(
          `imported motion ${track.channel.path} channel "${key}" cannot be represented by a clinical pose`,
        );
      if (track.channel.path === "translation" && bone !== "hips")
        throw new Error(
          `imported motion translation channel "${key}" must map to hips`,
        );
      if (interpolation !== null && track.interpolation !== interpolation)
        throw new Error(
          "imported motion channels use different interpolation laws that one clinical keyframe cannot preserve",
        );
      interpolation = track.interpolation;
      placed[mapped] = position;
    }
    if (interpolation === null)
      throw new Error("imported motion clip has no mapped channels");
    const law: AutoMovieInterpolation = interpolation;

    // Bone identities are already unique, so they alone define the stable order.
    const orderedMapping: readonly IOrdered[] = props.mapping
      .map(
        (entry: IAutoMovieImportedNodeBoneMapping, index: number): IOrdered => ({
          entry,
          source: sources[index]!,
          rotation: rotations[index],
          translation: translations[index],
        }),
      )
      .sort((left: IOrdered, right: IOrdered): number =>
        AutoMovieEngineText.compareCodeUnits(left.entry.bone, right.entry.bone),
      );
    const bones: readonly IMappedBone[] = orderedMapping.map(
      ({ entry, source, rotation }: IOrdered): IMappedBone => {
        if (rotation === undefined)
          throw new Error(
            `imported motion mapped node "${entry.node}" has no rotation channel`,
          );
        return {
          bone: entry.bone,
          track: rotation,
          rest: source.rest.rotation,
          constraint: source.constraint,
          axes:
            source.axes ??
            props.sourceJointAxes?.[entry.bone] ??
            AutoMovieEngineHumanoidJointAxes[entry.bone],
          frame:
            props.sourceRestFrames?.[entry.bone] ??
            AutoMovieEngineHumanoidRestFrame[entry.bone],
          admit: prepareUnitQuaternion(entry.node),
        };
      },
    );

    const keyTimes: number[] = props.clip.tracks
      .flatMap((track: IAutoMovieTrack): number[] => track.times)
      .sort((left: number, right: number): number => left - right)
      .filter(
        (time, index, sorted): boolean =>
          index === 0 || time !== sorted[index - 1],
      );
    if (keyTimes.length < 2)
      throw new Error(
        "imported motion needs at least two distinct authored key times",
      );

    const hips: IOrdered | undefined = orderedMapping.find(
      ({ entry }: IOrdered): boolean => entry.bone === "hips",
    );
    const rootTrack: number | undefined = hips?.translation;
    const readRoot: (
      sampled: readonly IAutoMovieSampledChannel[],
    ) => IAutoMovieTransform | null =
      rootTrack === undefined
        ? (): null => null
        : prepareRoot(rootTrack, hips!.source.rest.translation);
    const readers: readonly ILowerBone[] = bones.map(prepareLowerBone);

    // A clinical keyframe cannot ease by a cubic, so a cubic-spline clip lowers
    // to linearly eased keyframes and gains the knots its bound needs.
    const easing: IAutoMovieKeyframe["easing"] =
      law === "step" ? "step" : "linear";
    const sampleClip: AutoMovieEngineSequence.ISampleClip =
      AutoMovieEngineSequence.prepareSampleClip(props.clip);
    function lower(time: number): ILowered {
      // One sampled channel for each track of the clip, in its order.
      const sampled: IAutoMovieSampledChannel[] = sampleClip.sample(time);
      const lowered: readonly ILoweredBone[] = readers.map(
        (read: ILowerBone): ILoweredBone => read(sampled, time),
      );
      return {
        keyframe: {
          time,
          pose: {
            skeleton: props.sourceSkeleton.id,
            root: readRoot(sampled),
            joints: lowered.map(
              ({ joint }: ILoweredBone): IAutoMovieJointPose => joint,
            ),
          },
          expression: null,
          easing,
          bezier: null,
        },
        rotations: lowered.map(
          ({ rotation }: ILoweredBone): IAutoMovieQuaternion => rotation,
        ),
      };
    }

    const motion: IAutoMovieMotion = {
      id: props.motionId,
      skeleton: props.sourceSkeleton.id,
      duration: props.clip.duration,
      loop: props.clip.loop,
      keyframes: [],
      gaitCycle: null,
    };
    if (law !== "cubicspline") {
      motion.keyframes = keyTimes.map(
        (time: number): IAutoMovieKeyframe => lower(time).keyframe,
      );
      return motion;
    }

    // The reference grid: every source key, a branch knot, and each key
    // interval subdivided at the reference rate.
    const rate: number = props.sampleRate ?? IMPORT_SAMPLE_RATE;
    const tolerance: IAutoMovieMotionKeyTolerance =
      props.tolerance ?? IMPORT_TOLERANCE;
    const grid: number[] = [keyTimes[0]!];
    const branches: number[] = [0];
    for (let key: number = 1; key < keyTimes.length; ++key) {
      const window: number[] = AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
        keyTimes[key - 1]!,
        keyTimes[key]!,
        rate,
      );
      for (let index: number = 1; index < window.length; ++index)
        grid.push(window[index]!);
      branches.push(grid.length - 1);
    }
    const candidates: ILowered[] = grid.map(lower);
    const localOf: (pose: IAutoMoviePose) => readonly IAutoMovieQuaternion[] =
      prepareLocals(bones);
    const knots: number[] = selectMotionKnots(
      grid.length,
      branches,
      (from: number, to: number): MotionKnotSegment => {
        const poseAt: (t: number) => IAutoMoviePose =
          AutoMovieEngineMotionSampling.prepareSamplePose({
            ...motion,
            keyframes: [candidates[from]!.keyframe, candidates[to]!.keyframe],
          });
        return (sample: number): number => {
          const source: ILowered = candidates[sample]!;
          const pose: IAutoMoviePose = poseAt(grid[sample]!);

          // A zero error over a zero bound is NaN, which never exceeds; the
          // comparison, unlike Math.max, leaves it out instead of spreading it.
          let excess: number = 0;
          for (const [index, local] of localOf(pose).entries()) {
            const ratio: number =
              (AutoMovieEngineQuaternion.angle(
                local,
                source.rotations[index]!,
              ) *
                180) /
              Math.PI /
              tolerance.rotation;
            if (ratio > excess) excess = ratio;
          }
          const root: IAutoMovieTransform | null = source.keyframe.pose.root;
          if (root !== null) {
            const at: IAutoMovieVector3 = pose.root!.translation;
            const ratio: number =
              Math.hypot(
                at.x - root.translation.x,
                at.y - root.translation.y,
                at.z - root.translation.z,
              ) / tolerance.translation;
            if (ratio > excess) excess = ratio;
          }
          return excess;
        };
      },
    );
    motion.keyframes = knots.map(
      (index: number): IAutoMovieKeyframe => candidates[index]!.keyframe,
    );
    return motion;
  }

  /**
   * Concatenate nonempty admitted same-skeleton clips in seconds. Durations
   * must be finite and positive. Later time-zero frames that coincide with the
   * preceding endpoint transfer their easing to that endpoint. Pose and
   * expression values remain borrowed.
   */
  export function sequenceMotion(
    id: string,
    parts: IAutoMovieMotion[],
    loop: IAutoMovieMotion["loop"] = "none",
  ): IAutoMovieMotion {
    if (parts.length === 0) throw new Error("sequence parts must not be empty");

    const skeleton: string = parts[0]!.skeleton;
    for (const part of parts) {
      if (part.skeleton !== skeleton)
        throw new Error("sequence part skeletons must match");
      if (!(part.duration > 0 && part.duration < Infinity))
        throw new Error("sequence part duration must be finite and positive");
      if (part.keyframes.length === 0)
        throw new Error("sequence parts must have keyframes");
    }

    const keyframes: IAutoMovieKeyframe[] = [];
    let offset: number = 0;
    for (let p: number = 0; p < parts.length; ++p) {
      const part: IAutoMovieMotion = parts[p]!;
      const end: number = offset + part.duration;
      if (!(end > offset && end < Infinity))
        throw new RangeError(
          "The sequence clock cannot represent the part's duration.",
        );
      const preceding: IAutoMovieMotion | undefined = parts[p - 1];
      const hasSeam: boolean =
        preceding !== undefined &&
        preceding.keyframes.at(-1)?.time === preceding.duration;
      for (const k of part.keyframes) {
        const time: number = k.time + offset;
        const seam: IAutoMovieKeyframe | undefined = keyframes.at(-1);
        if (
          seam !== undefined &&
          k.time === 0 &&
          seam.time === offset &&
          hasSeam
        ) {
          // the kept seam keyframe carries the incoming part's first-segment
          // easing, sampleMotion eases each segment from its start (#1012)
          keyframes[keyframes.length - 1] = {
            ...seam,
            easing: k.easing,
            bezier: k.bezier,
          };
          continue;
        }
        if (seam !== undefined && time <= seam.time)
          throw new RangeError("The sequence clock cannot represent distinct keys.");
        keyframes.push({ ...k, time });
      }
      offset = end;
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
      gaitCycle: continuous && first !== null ? { ...first } : null,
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
    const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
      prepareKey("easeInOut");
    return {
      id,
      skeleton,
      duration,
      loop: "none",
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
    return {
      id,
      skeleton,
      duration,
      loop: "none",
      keyframes: [
        prepareKey("easeIn")(0, rest),
        prepareKey("easeOut")(duration * 0.4, pose),
        prepareKey("easeInOut")(duration, rest),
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
    const extended: number = props.duration * 0.5;
    const ease: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareEase("easeInOut");
    return AutoMovieEngineMotionClip.createDynamicActorPoseClip({
      ...props,
      landmarks: [extended],
      poseAt: (t: number): IAutoMoviePose | null => {
        const pose: IAutoMoviePose | null = props.poseAt(t);
        if (pose === null) return null;
        const weight: number = t >= extended ? 1 : ease(t / extended);
        return prepareActorWeightedArmPose(props.skeleton, pose)(weight);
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
    const peak: number = props.duration * 0.4;
    const span: number = props.duration - peak;
    const rise: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareEase("easeIn");
    const retract: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareEase("easeOut");
    return AutoMovieEngineMotionClip.createDynamicActorPoseClip({
      ...props,
      landmarks: [peak],
      poseAt: (t: number): IAutoMoviePose | null => {
        const pose: IAutoMoviePose | null = props.poseAt(t);
        if (pose === null) return null;
        // Both pieces meet at 1 on the peak.
        const weight: number =
          t < peak ? rise(t / peak) : 1 - retract((t - peak) / span);
        return prepareActorWeightedArmPose(props.skeleton, pose)(weight);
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
    const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
      prepareKey("linear");
    const keyframes: IAutoMovieKeyframe[] = [];
    for (const time of boneTargetTimes(props.duration, props.landmarks)) {
      const pose: IAutoMoviePose | null = props.poseAt(time);
      if (pose === null) return null;
      keyframes.push(key(time, pose));
    }
    return {
      id: props.id,
      skeleton: props.skeleton,
      duration: props.duration,
      loop: "none",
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
    let latest: number = -Infinity;
    for (let i: number = 0; i < sorted.length; ++i) {
      const p: IAutoMoviePlacement = sorted[i]!;
      const shifted: IAutoMovieKeyframe[] = p.motion.keyframes.map(
        (k: IAutoMovieKeyframe): IAutoMovieKeyframe => ({
          ...k,
          time: k.time + p.start,
        }),
      );
      const end: number = p.start + p.motion.duration;
      const next: IAutoMoviePlacement | undefined = sorted[i + 1];
      // hold this clip's final pose until the next clip begins
      if (next !== undefined && next.start > end)
        shifted.push({ ...shifted[shifted.length - 1]!, time: next.start });
      for (const key of shifted) {
        if (key.time <= latest) continue; // keep strictly increasing
        keyframes.push(key);
        latest = key.time;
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
      loop: "none",
      keyframes,
      gaitCycle,
    };
  }

  /**
   * Synthesize each uniquely named profile gait into a clip targeting the
   * supplied skeleton id, in the profile's own gait order; absent gaits yield an
   * empty list. This assigns clinical controls and identity without
   * inspecting body geometry.
   */
  export function bindProfileGaits(
    profile: IAutoMovieProfile,
    skeleton: string,
    samples: number,
  ): IAutoMovieMotion[] {
    const gaits: IAutoMovieGait[] = profile.gaits ?? [];
    assertUniqueProfileGaitNames(gaits);
    return gaits.map((gait: IAutoMovieGait): IAutoMovieMotion =>
      prepareGaitMotion(skeleton, gait, samples)(`${profile.id}:${gait.name}`),
    );
  }

  /**
   * Prepare the bake of one declarative gait cycle into samples+1 evenly timed
   * clinical poses, including a closing copy of cycle phase, by the clip's id
   * and the seconds into the cycle it starts at. gaitCycle records the wrapped
   * seed, and rig-specific ROM validation remains the consumer's responsibility.
   */
  export function prepareGaitMotion(
    skeleton: string,
    gait: IAutoMovieGait,
    samples: number,
  ): (id: string, phase?: number) => IAutoMovieMotion {
    const { period, limbs }: IAutoMovieGait = gait;
    if (samples < 1) throw new Error("gait samples must be a positive integer");
    if (period <= 0) throw new Error("gait period must be positive");
    assertUniqueGaitAxes(limbs);
    const root: (t: number) => IAutoMovieTransform | null =
      prepareGaitRoot(gait);
    const joints: (t: number) => IAutoMovieJointPose[] = prepareGaitJoints(
      limbs,
      period,
    );
    const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
      prepareKey("linear");
    return (id: string, phase: number = 0): IAutoMovieMotion => {
      const phaseAt: number = AutoMovieEngineMath.positiveModulo(phase, period);
      const keyframes: IAutoMovieKeyframe[] = [];
      for (let i: number = 0; i <= samples; ++i) {
        const time: number = (i / samples) * period;
        const cycle: number = AutoMovieEngineMath.addPositiveModulo(
          phaseAt,
          time,
          period,
        );
        keyframes.push(
          key(time, { skeleton, root: root(cycle), joints: joints(cycle) }),
        );
      }
      return {
        id,
        skeleton,
        duration: period,
        loop: "repeat",
        keyframes,
        // The bake IS one cycle; a phase-seeded bake starts mid-stride, so its
        // local t = 0 sits at `phase` within the cycle: phase(t) = (phase + t) %
        // period, and the NEXT beat's end-state records the true stride position.
        gaitCycle: { period, phaseAt },
      };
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
    const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
      prepareKey("easeInOut");
    if (kind === "jump") {
      const keyframes: IAutoMovieKeyframe[] = JUMP_STOPS.map(
        ({ ratio, rootY, legFlex }: IJumpStop): IAutoMovieKeyframe =>
          key(ratio * duration, jumpPose(skeleton, rootY, legFlex)),
      );
      return { id, skeleton, duration, loop: "none", keyframes };
    }
    const shape: readonly IGestureStop[] | null = gestureShape(kind);
    if (shape === null) return null;
    const keyframes: IAutoMovieKeyframe[] = shape.map(
      ({ ratio, joints }: IGestureStop): IAutoMovieKeyframe =>
        key(ratio * duration, {
          skeleton,
          root: null,
          joints: joints.map(
            (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({ ...joint }),
          ),
        }),
    );
    return { id, skeleton, duration, loop: "none", keyframes };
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

    const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
      prepareKey("linear");
    return {
      id,
      skeleton,
      duration,
      loop: "none",
      keyframes: [
        key(0, { ...pose, skeleton }),
        key(duration, { ...pose, skeleton }),
      ],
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
    const flinch: IAutoMoviePose = AutoMovieEnginePhysics.prepareImpactRecoil(
      chain,
      skeleton,
    )(push);
    const key: (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe =
      prepareKey("easeOut");
    return {
      id,
      skeleton: skeleton.id,
      duration,
      loop: "none",
      keyframes: [
        key(0, rest),
        key(peak, flinch),
        prepareKey("easeInOut")(duration, rest),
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
   * At each baked translation or rotation key the two compose to the source. Use it to loop a walk or to drive its travel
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
   */
  export function extractRoot(
    props: IExtractRoot,
  ):
    | IAutoMovieMotionPreparationSuccess<IExtractedRoot>
    | IAutoMovieEngineRefusal<ExtractRootRefusal> {
    const { clip, node } = props;
    const named = clip.tracks.filter(
      ({ channel }) => channel.kind === "node" && channel.node === node,
    );
    const moving = named.filter(
      ({ channel }) =>
        channel.kind === "node" &&
        (channel.path === "translation" || channel.path === "rotation"),
    );
    if (!moving.length)
      return {
        success: false,
        type: named.length ? "track" : "node",
        axis: "node",
        value: 0,
        feasible: null,
        fix: "Choose a node with translation or rotation keys.",
      };
    const times = ascending(moving.flatMap((track) => track.times));
    const sampler = AutoMovieEngineSequence.prepareSampleClip({
      ...clip,
      loop: "none",
      tracks: moving,
    });
    const translation = moving.findIndex(
      ({ channel }) =>
        channel.kind === "node" && channel.path === "translation",
    );
    const rotation = moving.findIndex(
      ({ channel }) => channel.kind === "node" && channel.path === "rotation",
    );
    const frames = times.map((time): IAutoMovieRigidTransform => {
      const sampled = sampler.sample(time);
      const p = sampled[translation]?.value;
      const q = sampled[rotation]?.value;
      return {
        position: p ? { x: p[0]!, y: p[1]!, z: p[2]! } : { x: 0, y: 0, z: 0 },
        rotation: q
          ? { x: q[0]!, y: q[1]!, z: q[2]!, w: q[3]! }
          : AutoMovieEngineQuaternion.identity(),
      };
    });
    const reference: IAutoMovieRigidTransform = (props.reference ?? frames[0])!;
    const inverse = AutoMovieEngineQuaternion.inverse(reference.rotation);
    const axes = props.translation ?? ["x", "z"];
    const roots = frames.map((frame): IAutoMovieRigidTransform => {
      const position = { x: 0, y: 0, z: 0 };
      for (const axis of axes)
        position[axis] = frame.position[axis] - reference.position[axis];
      const q = AutoMovieEngineQuaternion.multiply(frame.rotation, inverse);
      const pole = q.x * q.y + q.z * q.w;
      const heading =
        props.yaw === false
          ? 0
          : Math.abs(pole) > 0.499999
          ? 2 * Math.sign(pole) * Math.atan2(q.x, q.w)
          : Math.atan2(
              2 * (q.y * q.w - q.x * q.z),
              1 - 2 * (q.y * q.y + q.z * q.z),
            );
      return {
        position,
        rotation: {
          x: 0,
          y: Math.sin(heading / 2),
          z: 0,
          w: Math.cos(heading / 2),
        },
      };
    });
    const residual = frames.map((frame, i) =>
      prepareRelativeTransform(roots[i]!)(frame),
    );
    const rootKeys: ITransformKeys = { node, positions: [], rotations: [] };
    const localKeys: ITransformKeys = { node, positions: [], rotations: [] };
    const first = residual[0]!;
    const last = residual[residual.length - 1]!;
    const drift = AutoMovieEngineVector3.subtract(
      first.position,
      last.position,
    );
    const correction = AutoMovieEngineQuaternion.prepareSlerp(
      AutoMovieEngineQuaternion.identity(),
      AutoMovieEngineQuaternion.multiply(
        first.rotation,
        AutoMovieEngineQuaternion.inverse(last.rotation),
      ),
    );
    for (const [i, frame] of residual.entries()) {
      let root = roots[i]!;
      let local = frame;
      if (props.loop && times.length > 1) {
        const alpha =
          (times[i]! - times[0]!) / (times[times.length - 1]! - times[0]!);
        local = {
          position: AutoMovieEngineVector3.addScaled(
            frame.position,
            drift,
            alpha,
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            correction(alpha),
            frame.rotation,
          ),
        };
        root = AutoMovieEngineRigidTransform.prepareCompose(frames[i]!)(
          AutoMovieEngineRigidTransform.inverse(local),
        );
      }
      roots[i] = root;
      appendEntityFrame(rootKeys, root);
      appendEntityFrame(localKeys, local);
    }
    return {
      success: true,
      value: {
        clip: {
          ...clip,
          loop: props.loop ? "repeat" : clip.loop,
          tracks: [
            ...clip.tracks.filter((track) => !moving.includes(track)),
            ...entityTracks(localKeys, times),
          ],
        },
        root: { ...clip, tracks: entityTracks(rootKeys, times) },
        travel: prepareRelativeTransform(roots[0]!)(roots[roots.length - 1]!),
      },
    };
  }
}

/*
 * Wrap a cycle position into `[0, 1)`.
 */
function wrap01(x: number): number {
  return AutoMovieEngineMath.positiveModulo(x, 1);
}

/*
 * Prepare the keys of one easing: each key eases out of itself.
 */
function prepareKey(
  easing: IAutoMovieKeyframe["easing"],
): (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe {
  return (time: number, pose: IAutoMoviePose): IAutoMovieKeyframe => ({
    time,
    pose,
    expression: null,
    easing,
    bezier: null,
  });
}

function prepareGaitPhaseEase(
  curve: IAutoMovieGaitLimb["stanceEasing"],
  bezier: IAutoMovieGaitLimb["stanceBezier"],
): (u: number) => number {
  return curve === "cubicBezier" && bezier !== undefined && bezier !== null
    ? AutoMovieEngineMotionSampling.prepareCubicBezierEasing([
        bezier.x1,
        bezier.y1,
        bezier.x2,
        bezier.y2,
      ])
    : AutoMovieEngineMotionSampling.prepareEase(curve ?? "linear");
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
    .filter((time: number): boolean => time > 0 && time < motion.duration)
    .sort((a: number, b: number): number => a - b);
  const times: number[] = ascending([
    ...AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
      0,
      motion.duration,
      sampleRate,
    ),
    ...branchTimes,
  ]);
  // Both lists ascend, so one walk meets every branch time on the grid.
  const branches: number[] = [];
  let branch: number = 0;
  for (let index: number = 0; index < times.length; ++index) {
    while (branch < branchTimes.length && branchTimes[branch]! < times[index]!)
      ++branch;
    if (branchTimes[branch] === times[index]) branches.push(index);
  }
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
  const rows: readonly number[][] = times.map(
    (_: number, index: number): number[] =>
      values.slice(width * index, width * index + width),
  );
  const knots: number[] = selectMotionKnots(
    times.length,
    branches,
    (from: number, to: number): MotionKnotSegment => {
      const left: number[] = rows[from]!;
      const right: number[] = rows[to]!;
      const start: number = times[from]!;
      const span: number = times[to]! - start;
      const read = rotation
        ? prepareSlerpChannelValues(left, right)
        : prepareLerpChannelValues(left, right);
      return (sample: number): number => {
        const u: number = (times[sample]! - start) / span;
        const source: number[] = rows[sample]!;
        return rotation
          ? geodesicDegrees(read(u), source) /
              tolerance.rotation
          : transformDistance(read(u), source) /
              tolerance.translation;
      };
    },
  );
  return {
    ...track,
    times: knots.map((index: number): number => times[index]!),
    values: knots.flatMap((index: number): number[] => rows[index]!),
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
  // Each binding's authored link and joint node resolve here, once.
  const { bones }: IAutoMovieEntity<Link>["rig"] = entity.rig;
  const root: Link | undefined = bones.find(
    (bone) => bone.parent === null,
  )?.bone;
  const records = bindings.map(({ link, node }, index) => {
    const record = bones.find((bone) => bone.bone === link);
    if (record === undefined)
      throw new RangeError(`Unknown entity clip link ${link}.`);
    for (let k: number = 0; k < index; ++k)
      if (bindings[k]!.link === link || bindings[k]!.node.id === node.id)
        throw new RangeError(
          `Duplicate entity clip link or joint node ${link} (${node.id}).`,
        );
    const scale: IAutoMovieVector3 = node.transform.scale;
    if (scale.x !== 1 || scale.y !== 1 || scale.z !== 1)
      throw new RangeError(
        `Entity clip joint node ${node.id} needs unit scale.`,
      );
    return record;
  });

  const tracks: ILinkKeys<Link>[] = bindings.map(({ link, node }, index) => {
    const parent: Link | null | undefined =
      node.parent === null
        ? null
        : bindings.find((other) => other.node.id === node.parent)?.link;
    const rigParent: Link | null = records[index]!.parent;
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

function prepareRelativeTransform(
  parent: IAutoMovieRigidTransform,
): (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    parent.rotation,
  );
  return (frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(frame.position, parent.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
  });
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
      (time: number, index: number, sorted: readonly number[]): boolean =>
        index === 0 || time !== sorted[index - 1],
    );
}

function assertUniqueProfileGaitNames(gaits: readonly IAutoMovieGait[]): void {
  for (let i: number = 0; i < gaits.length; ++i)
    for (let k: number = 0; k < i; ++k)
      if (gaits[k]!.name === gaits[i]!.name)
        throw new Error(`duplicate profile gait name ${gaits[i]!.name}`);
}

function prepareGaitRoot(
  gait: IAutoMovieGait,
): (t: number) => IAutoMovieTransform | null {
  if (gait.rootBob === undefined) return (): null => null;
  const { period }: IAutoMovieGait = gait;
  const { phase, center, amplitude }: NonNullable<IAutoMovieGait["rootBob"]> =
    gait.rootBob;
  return (t: number): IAutoMovieTransform => {
    const cycle: number = wrap01(t / period + phase);
    return AutoMovieEngineTransform.of(
      {
        x: 0,
        y: center + amplitude * Math.sin(cycle * Math.PI * 2),
        z: 0,
      },
      AutoMovieEngineQuaternion.identity(),
    );
  };
}

/* One bone a gait drives: each axis by cycle time, null where none drives it. */
interface IGaitJoint {
  bone: AutoMovieHumanoidBone;
  flexion: (t: number) => number | null;
  abduction: (t: number) => number | null;
  twist: (t: number) => number | null;
}

function prepareGaitJoints(
  limbs: readonly IAutoMovieGaitLimb[],
  period: number,
): (t: number) => IAutoMovieJointPose[] {
  // A limb's bone resolves to its joint where the limb enters.
  const joints: IGaitJoint[] = [];
  for (const limb of limbs) {
    let joint: IGaitJoint | undefined = joints.find(
      (candidate: IGaitJoint): boolean => candidate.bone === limb.bone,
    );
    if (joint === undefined) {
      joint = {
        bone: limb.bone,
        flexion: (): null => null,
        abduction: (): null => null,
        twist: (): null => null,
      };
      joints.push(joint);
    }
    const angle: (t: number) => number =
      AutoMovieEngineMotionClip.prepareGaitLimbFlexion(limb, period);
    if (limb.axis === "abduction") joint.abduction = angle;
    else if (limb.axis === "twist") joint.twist = angle;
    else joint.flexion = angle;
  }
  return (t: number): IAutoMovieJointPose[] =>
    joints.map(
      (joint: IGaitJoint): IAutoMovieJointPose => ({
        bone: joint.bone,
        flexion: joint.flexion(t),
        abduction: joint.abduction(t),
        twist: joint.twist(t),
      }),
    );
}

function assertUniqueGaitAxes(limbs: readonly IAutoMovieGaitLimb[]): void {
  for (let i: number = 0; i < limbs.length; ++i) {
    const limb: IAutoMovieGaitLimb = limbs[i]!;
    const axis: NonNullable<IAutoMovieGaitLimb["axis"]> =
      limb.axis ?? "flexion";
    for (let k: number = 0; k < i; ++k)
      if (
        limbs[k]!.bone === limb.bone &&
        (limbs[k]!.axis ?? "flexion") === axis
      )
        throw new Error(`duplicate gait row for ${limb.bone}.${axis}`);
  }
}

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
interface IGestureStop {
  /* Its share of the action's duration. */
  ratio: number;

  /* The joints it states. */
  joints: readonly IAutoMovieJointPose[];
}

const BOW: readonly IGestureStop[] = [
  {
    ratio: 0,
    joints: [
      gestureJoint("spine", { flexion: 0 }),
      gestureJoint("head", { flexion: 0 }),
    ],
  },
  {
    ratio: 0.35,
    joints: [
      gestureJoint("spine", { flexion: 50 }),
      gestureJoint("head", { flexion: 15 }),
    ],
  },
  {
    ratio: 0.7,
    joints: [
      gestureJoint("spine", { flexion: 50 }),
      gestureJoint("head", { flexion: 15 }),
    ],
  },
  {
    ratio: 1,
    joints: [
      gestureJoint("spine", { flexion: 0 }),
      gestureJoint("head", { flexion: 0 }),
    ],
  },
];

const NOD: readonly IGestureStop[] = [
  { ratio: 0, joints: [gestureJoint("head", { flexion: 0 })] },
  { ratio: 0.25, joints: [gestureJoint("head", { flexion: 22 })] },
  { ratio: 0.5, joints: [gestureJoint("head", { flexion: 2 })] },
  { ratio: 0.75, joints: [gestureJoint("head", { flexion: 22 })] },
  { ratio: 1, joints: [gestureJoint("head", { flexion: 0 })] },
];

const SHAKE: readonly IGestureStop[] = [
  { ratio: 0, joints: [gestureJoint("head", { twist: 0 })] },
  { ratio: 0.25, joints: [gestureJoint("head", { twist: 30 })] },
  { ratio: 0.5, joints: [gestureJoint("head", { twist: -30 })] },
  { ratio: 0.75, joints: [gestureJoint("head", { twist: 30 })] },
  { ratio: 1, joints: [gestureJoint("head", { twist: 0 })] },
];

const CROUCH: readonly IGestureStop[] = [
  { ratio: 0, joints: crouchPose(0) },
  { ratio: 0.3, joints: crouchPose(1) },
  { ratio: 0.7, joints: crouchPose(1) },
  { ratio: 1, joints: crouchPose(0) },
];

/*
 * A front kick with the right leg: chamber the knee up, snap the shin out,
 * re-chamber, lower. Hip flexion raises the leg (no abduction, so no mirror
 * issue); the small spine extension counter-balances. All within humanoid
 * ROM (upperLeg flexion ≤120, knee ≤150, spine ≥−30).
 */
const KICK: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  {
    ratio: 0.22,
    joints: [
      gestureJoint("rightUpperLeg", { flexion: 55 }),
      gestureJoint("rightLowerLeg", { flexion: 75 }),
      gestureJoint("spine", { flexion: -6 }),
    ],
  },
  {
    ratio: 0.42,
    joints: [
      gestureJoint("rightUpperLeg", { flexion: 68 }),
      gestureJoint("rightLowerLeg", { flexion: 6 }),
      gestureJoint("spine", { flexion: -8 }),
    ],
  },
  {
    ratio: 0.62,
    joints: [
      gestureJoint("rightUpperLeg", { flexion: 52 }),
      gestureJoint("rightLowerLeg", { flexion: 72 }),
      gestureJoint("spine", { flexion: -5 }),
    ],
  },
  { ratio: 1, joints: [] },
];

/*
 * A stagger: the trunk lurches off balance (spine bends and leans to one
 * side), a leg braces, then overcorrects the other way and settles (a
 * trunk/leg loss of balance, no arm abduction). All within humanoid ROM
 * (spine flexion ≤80/extension ≥−30, abduction ±35).
 */
const STAGGER: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  {
    ratio: 0.2,
    joints: [
      gestureJoint("spine", { flexion: 18, abduction: 24 }),
      gestureJoint("rightUpperLeg", { flexion: 30 }),
      gestureJoint("rightLowerLeg", { flexion: 22 }),
    ],
  },
  {
    ratio: 0.5,
    joints: [
      gestureJoint("spine", { flexion: 6, abduction: -20 }),
      gestureJoint("leftUpperLeg", { flexion: 24 }),
      gestureJoint("leftLowerLeg", { flexion: 16 }),
    ],
  },
  { ratio: 0.75, joints: [gestureJoint("spine", { flexion: 8, abduction: 6 })] },
  { ratio: 1, joints: [] },
];

/*
 * A one-arm wave: raise the right arm (clinical +abduction, read up through
 * the rest frame) and swing the forearm side to side at the elbow, the idle
 * left arm resting down at the side (not left in the T-pose rest).
 */
const WAVE: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  { ratio: 0.15, joints: wavePose(0) },
  { ratio: 0.4, joints: wavePose(55) },
  { ratio: 0.65, joints: wavePose(12) },
  { ratio: 0.85, joints: wavePose(55) },
  { ratio: 1, joints: [] },
];

/*
 * A two-arm celebration: both arms thrown up in a V and pumped. In clinical
 * space the raise is +abduction on both arms alike: no per-side mirror.
 */
const CELEBRATE: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  { ratio: 0.22, joints: celebratePose(1) },
  { ratio: 0.45, joints: celebratePose(1.1) },
  { ratio: 0.7, joints: celebratePose(1) },
  { ratio: 1, joints: [] },
];

/*
 * Draw a bow (right-handed): the left arm reaches forward to hold the bow
 * (clinical flexion raises it to the horizontal, elbow near-straight), the
 * right hand draws the string back to the cheek (shoulder abducted to
 * shoulder height, elbow folded hard) and holds, then the loose springs the
 * draw hand forward.
 */
const DRAW: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  { ratio: 0.3, joints: drawPose() },
  { ratio: 0.62, joints: drawPose() },
  {
    ratio: 0.82,
    joints: [
      gestureJoint("leftUpperArm", { flexion: 86, abduction: 8 }),
      gestureJoint("rightUpperArm", { abduction: 70, flexion: 34 }),
      gestureJoint("rightLowerArm", { flexion: 30 }),
    ],
  },
  { ratio: 1, joints: [] },
];

/*
 * An overhand throw (right-handed): the throwing arm cocks up-and-back with
 * the elbow loaded while the trunk coils away and the lead (left) arm points
 * out for aim; then the arm whips forward and down as the trunk uncoils and
 * the lead arm pulls in. A stylised sagittal throw, all inside the humanoid
 * ROM. Both arms are posed so the off arm never hangs in the T-pose rest.
 */
const THROW: readonly IGestureStop[] = [
  { ratio: 0, joints: [] },
  {
    ratio: 0.3,
    joints: [
      gestureJoint("rightUpperArm", { abduction: 92, flexion: -46 }),
      gestureJoint("rightLowerArm", { flexion: 108 }),
      gestureJoint("leftUpperArm", { abduction: 18, flexion: 62 }),
      gestureJoint("leftLowerArm", { flexion: 16 }),
      gestureJoint("spine", { flexion: -8, twist: -22 }),
    ],
  },
  {
    ratio: 0.52,
    joints: [
      gestureJoint("rightUpperArm", { abduction: 104, flexion: 60 }),
      gestureJoint("rightLowerArm", { flexion: 16 }),
      gestureJoint("leftUpperArm", { abduction: 24, flexion: -22 }),
      gestureJoint("leftLowerArm", { flexion: 24 }),
      gestureJoint("spine", { flexion: 16, twist: 16 }),
    ],
  },
  {
    ratio: 0.74,
    joints: [
      gestureJoint("rightUpperArm", { abduction: 62, flexion: 30 }),
      gestureJoint("rightLowerArm", { flexion: 36 }),
      gestureJoint("leftUpperArm", { abduction: 20, flexion: -10 }),
      gestureJoint("spine", { flexion: 12, twist: 4 }),
    ],
  },
  { ratio: 1, joints: [] },
];

/*
 * A generic gesture's stops over the beat, or none for a kind the engine does
 * not author.
 */
function gestureShape(kind: string): readonly IGestureStop[] | null {
  switch (kind) {
    case "bow":
      return BOW;
    case "nod":
      return NOD;
    case "shake":
      return SHAKE;
    case "crouch":
      return CROUCH;
    case "kick":
      return KICK;
    case "stagger":
      return STAGGER;
    case "wave":
      return WAVE;
    case "celebrate":
      return CELEBRATE;
    case "draw":
      return DRAW;
    case "throw":
      return THROW;
    default:
      return null;
  }
}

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
const JUMP_STOPS: readonly IJumpStop[] = [
  { ratio: 0, rootY: 0, legFlex: 0 }, // rest
  { ratio: 0.2, rootY: -0.05, legFlex: 40 }, // coil: dip and bend
  { ratio: 0.36, rootY: 0.03, legFlex: 6 }, // push off: extend
  { ratio: 0.58, rootY: 0.34, legFlex: 24 }, // apex: peak, legs tucked
  { ratio: 0.8, rootY: 0, legFlex: 46 }, // land: absorb
  { ratio: 1, rootY: 0, legFlex: 0 }, // recover
];

interface IJumpStop {
  /* Its share of the jump's duration. */
  ratio: number;

  /* The root's rise, metres. */
  rootY: number;

  /* The legs' bend, degrees. */
  legFlex: number;
}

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

/*
 * The reference rate of a cubic-spline clip's grid, samples per second.
 */
const IMPORT_SAMPLE_RATE: number = 120;

/*
 * The default bound of a cubic-spline lowering: the resolution to which the
 * engine resolves a joint's angle, and 0.1 mm, finer than every clearance and
 * contact verdict, which read millimetres.
 */
const IMPORT_TOLERANCE: IAutoMovieMotionKeyTolerance = {
  rotation: AutoMovieEngineRomTolerance,
  translation: 1e-4,
};

/*
 * One source instant lowered.
 */
interface ILowered {
  /*
   * The clinical keyframe at that instant.
   */
  keyframe: IAutoMovieKeyframe;

  /*
   * Per mapped bone in canonical order, the source's local rotation the
   * keyframe's joint was decomposed from.
   */
  rotations: IAutoMovieQuaternion[];
}

/*
 * A skeleton bone and whether a motion's keys articulate it.
 */
interface IClipBone {
  bone: IAutoMovieBone;
  articulated: boolean;
}

/*
 * A mapping entry with its tracks' positions in the clip.
 */
interface IOrdered {
  entry: IAutoMovieImportedNodeBoneMapping;

  /*
   * Its bone's record in the source skeleton.
   */
  source: IAutoMovieSkeleton["bones"][number];

  rotation: number | undefined;
  translation: number | undefined;
}

/*
 * One mapped bone, in canonical order.
 */
interface IMappedBone {
  bone: AutoMovieHumanoidBone;

  /*
   * Its rotation track, by its position in the clip.
   */
  track: number;

  /*
   * Its rest rotation.
   */
  rest: IAutoMovieQuaternion;

  constraint: IAutoMovieSkeleton["bones"][number]["constraint"];
  axes: IAutoMovieJointAxes | undefined;
  frame: IAutoMovieRestFrame | undefined;

  /*
   * A sampled rotation of its node, refused unless of unit length.
   */
  admit: (value: readonly number[], t: number) => IAutoMovieQuaternion;
}

/*
 * One bone's clinical joint and the source's local rotation it was decomposed
 * from.
 */
interface ILoweredBone {
  joint: IAutoMovieJointPose;
  rotation: IAutoMovieQuaternion;
}

/*
 * One bone lowered from the clip's sampled channels at a second.
 */
interface ILowerBone {
  (sampled: readonly IAutoMovieSampledChannel[], t: number): ILoweredBone;
}

function prepareLowerBone({
  bone,
  track,
  rest,
  constraint,
  axes,
  frame,
  admit,
}: IMappedBone): ILowerBone {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(rest);
  const decompose: (
    relative: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematics.prepareDecomposeJointRotation(axes, frame, {
      bone,
      constraint: AutoMovieEngineKinematics.getConstraint(bone, constraint),
    });
  return (
    sampled: readonly IAutoMovieSampledChannel[],
    t: number,
  ): ILoweredBone => {
    const rotation: IAutoMovieQuaternion = admit(sampled[track]!.value, t);
    return {
      joint: {
        bone,
        ...decompose(AutoMovieEngineQuaternion.multiply(inverse, rotation)),
      },
      rotation,
    };
  };
}

/*
 * A reader of each mapped bone's local rotation in a pose interpolated between
 * two lowered keyframes: each keyframe holds one joint of every mapped bone in
 * the canonical order, and the interpolation keeps that order, so the pose's
 * joint at a bone's place is that bone's.
 */
function prepareLocals(
  bones: readonly IMappedBone[],
): (pose: IAutoMoviePose) => readonly IAutoMovieQuaternion[] {
  const composers: readonly AutoMovieEngineKinematicsJointRotation.IComposer[] =
    bones.map(
      ({
        axes,
        frame,
      }: IMappedBone): AutoMovieEngineKinematicsJointRotation.IComposer =>
        AutoMovieEngineKinematics.prepareJointToQuaternion(axes, frame),
    );
  return (pose: IAutoMoviePose): readonly IAutoMovieQuaternion[] =>
    bones.map(({ rest }: IMappedBone, index: number): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.multiply(
        rest,
        composers[index]!(pose.joints[index]!),
      ),
    );
}

/*
 * A reader of the root from the clip's sampled channels.
 */
function prepareRoot(
  track: number,
  rest: IAutoMovieVector3,
): (sampled: readonly IAutoMovieSampledChannel[]) => IAutoMovieTransform {
  return (sampled: readonly IAutoMovieSampledChannel[]): IAutoMovieTransform => {
    const value: readonly number[] = sampled[track]!.value;
    return AutoMovieEngineTransform.of(
      {
        x: value[0]! - rest.x,
        y: value[1]! - rest.y,
        z: value[2]! - rest.z,
      },
      { x: 0, y: 0, z: 0, w: 1 },
    );
  };
}

/*
 * A reader of a node's sampled rotation, refused unless of unit length.
 */
function prepareUnitQuaternion(
  node: string,
): (value: readonly number[], t: number) => IAutoMovieQuaternion {
  return (value: readonly number[], t: number): IAutoMovieQuaternion => {
    const quaternion: IAutoMovieQuaternion = {
      x: value[0]!,
      y: value[1]!,
      z: value[2]!,
      w: value[3]!,
    };
    const squaredLength: number =
      quaternion.x * quaternion.x +
      quaternion.y * quaternion.y +
      quaternion.z * quaternion.z +
      quaternion.w * quaternion.w;
    if (Math.abs(squaredLength - 1) > 1e-6)
      throw new Error(
        `imported motion node "${node}" quaternion at ${t} must be unit length`,
      );
    return quaternion;
  };
}
