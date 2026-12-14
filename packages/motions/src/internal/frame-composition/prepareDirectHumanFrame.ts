import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareLayPreparedRoot } from "../prepared-track-sampling/prepareLayPreparedRoot";
import { prepareWritePreparedJoint } from "../prepared-track-sampling/prepareWritePreparedJoint";
import { prepareWritePreparedLimb } from "../prepared-track-sampling/prepareWritePreparedLimb";
import { prepareWritePreparedLimbPrefix } from "../prepared-track-sampling/prepareWritePreparedLimbPrefix";
import { prepareProjectedHumanFrameInclude as include } from "./prepareProjectedHumanFrameInclude";

const EMPTY_INPUTS: IAutoMovieMotionHumanEvaluator.ISample["inputs"] = [];
const EMPTY_LIMBS: IAutoMovieMotionHumanPosture["limbs"] = {};
const ZERO_VEC: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

interface IDirectFrameLayout {
  readonly skeletonId: string;
  readonly output: ReadonlySet<AutoMovieHumanoidBone>;
  readonly rowBones: readonly AutoMovieHumanoidBone[];
  readonly rowCount: number;
  readonly rowSettled: Uint8Array;
  readonly standardProjection: boolean;
  readonly projectJoint: IAutoMovieClampPose.IJoints;
  readonly projectValues: IAutoMovieClampPose.IJoints["values"];
  readonly zeroF: Float64Array;
  readonly zeroA: Float64Array;
  readonly zeroT: Float64Array;
}

interface IBodyDirectFrameCache {
  readonly skeleton: IAutoMovieMotionHumanBody["skeleton"];
  readonly topology: IAutoMovieMotionHumanBody["topology"];
  readonly settled: IAutoMovieMotionHumanBody["settled"];
  readonly projection: IAutoMovieMotionHumanBody["projection"];
  readonly projectionJoints: IAutoMovieMotionHumanBody["projection"]["joints"];
  readonly projectionJointsValues: IAutoMovieMotionHumanBody["projection"]["joints"]["values"];
  readonly projectionValues: IAutoMovieMotionHumanBody["projection"]["values"];
  readonly reachable: ReadonlySet<AutoMovieHumanoidBone>;
  readonly settledSet: ReadonlySet<AutoMovieHumanoidBone>;
  readonly layouts: Map<string, IDirectFrameLayout>;
}

interface IDirectRootStep {
  readonly kind: 0;
  readonly start: number;
  readonly end: number;
  readonly lay: ReturnType<typeof prepareLayPreparedRoot>;
}

interface IDirectJointStep {
  readonly kind: 1;
  readonly start: number;
  readonly end: number;
  readonly write: ReturnType<typeof prepareWritePreparedJoint>;
}

interface IDirectLimbStep {
  readonly kind: 2;
  readonly start: number;
  readonly end: number;
  readonly apply: (t: number, posture: IAutoMovieMotionHumanPosture) => void;
}

type DirectStep = IDirectRootStep | IDirectJointStep | IDirectLimbStep;

const BODY_DIRECT_FRAME_CACHE: WeakMap<
  IAutoMovieMotionHumanBody,
  IBodyDirectFrameCache
> = new WeakMap();

/**
 * Bind a direct world-space motion's exact track and joint dependencies for
 * any explicit bone demand, including full-skeleton demands, bypassing segment
 * composition and intermediate posture-dictionary materialization when no
 * overlays, holds, layers, sources, or posture tracks apply.
 *
 * Follows ozz-animation's separation of prepared track sampling from composed
 * blending (`guillaumeblanc/ozz-animation@744eb9d`, MIT,
 * `src/animation/runtime/sampling_job.cc`).
 */
export function prepareDirectHumanFrame(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  requested: readonly AutoMovieHumanoidBone[],
): ((t: number) => IAutoMoviePose) | undefined {
  const layout: IDirectFrameLayout = readDirectFrameLayout(body, requested);
  // The output already contains every requested ancestor. A world
  // target needs the parent, never an unrequested descendant.
  const reads: ReadonlySet<AutoMovieHumanoidBone> = layout.output;
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
  const sourceTracks: readonly IAutoMovieMotionHumanPreparedTrack[] =
    motion.tracks;
  for (let i: number = sourceTracks.length - 1; i >= 0; --i) {
    const track: IAutoMovieMotionHumanPreparedTrack = sourceTracks[i]!;
    if (track.type === "prop") continue;
    if (track.source !== undefined) return undefined;
    if (track.type === "root") tracks.push(track);
    else if (track.type === "joint") {
      if (reads.has(track.bone)) tracks.push(track);
    } else if (track.type === "limb") {
      const constants: IAutoMoviePrepareChainConstants.IConstants | undefined =
        body.chains[track.limb];
      if (
        constants === undefined ||
        track.on !== undefined ||
        track.input !== undefined ||
        track.inputFollow !== undefined
      )
        return undefined;
      const { upper, lower, effector }: IAutoMoviePlantChain = constants.chain;
      if (!reads.has(upper) && !reads.has(lower) && !reads.has(effector))
        continue;
      tracks.push(track);
    } else return undefined;
  }

  const stepCount: number = tracks.length;
  const steps: DirectStep[] = new Array<DirectStep>(stepCount);
  for (let i: number = 0; i < stepCount; ++i) {
    const track: IAutoMovieMotionHumanPreparedTrack =
      tracks[stepCount - 1 - i]!;
    if (track.type === "root") {
      steps[i] = {
        kind: 0,
        start: track.start,
        end: track.end,
        lay: prepareLayPreparedRoot(track),
      };
    } else if (track.type === "joint") {
      steps[i] = {
        kind: 1,
        start: track.start,
        end: track.end,
        write: prepareWritePreparedJoint(body, track),
      };
    } else {
      steps[i] = {
        kind: 2,
        start: track.start,
        end: track.end,
        apply: prepareDirectLimbApply(
          body,
          track as IAutoMovieMotionHumanPreparedLimb,
          reads,
        ),
      };
    }
  }

  const {
    skeletonId,
    rowBones,
    rowCount,
    rowSettled,
    standardProjection,
    projectJoint,
    projectValues,
    zeroF,
    zeroA,
    zeroT,
  }: IDirectFrameLayout = layout;
  const resetBones: AutoMovieHumanoidBone[] = Array.from(reads);
  const resetCount: number = resetBones.length;
  const sharedJoints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (let i: number = 0; i < resetCount; ++i)
    sharedJoints[resetBones[i]!] = undefined;
  let busy: boolean = false;

  return (t: number): IAutoMoviePose => {
    const ownShared: boolean = !busy;
    if (ownShared) busy = true;
    const sourceJoints: IAutoMovieMotionHumanPosture["joints"] = ownShared
      ? sharedJoints
      : {};
    try {
      let posture: IAutoMovieMotionHumanPosture = {
        root: ZERO_VEC,
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: sourceJoints,
        limbs: EMPTY_LIMBS,
      };
      for (let i: number = 0; i < stepCount; ++i) {
        const step: DirectStep = steps[i]!;
        if (!(step.start <= t && t < step.end)) continue;
        if (step.kind === 1) step.write(t, sourceJoints);
        else if (step.kind === 2) step.apply(t, posture);
        else posture = step.lay(t, EMPTY_INPUTS, posture);
      }
      const rotation: IAutoMovieQuaternion =
        Object.is(posture.pitch, 0) &&
        Object.is(posture.roll, 0) &&
        Object.is(posture.yaw, 0)
          ? { x: 0, y: 0, z: 0, w: 1 }
          : humanPostureHeading(posture);
      const joints: IAutoMovieJointPose[] =
        new Array<IAutoMovieJointPose>(rowCount);
      for (let i: number = 0; i < rowCount; ++i) {
        const bone: AutoMovieHumanoidBone = rowBones[i]!;
        const angles: readonly [number, number, number] | undefined =
          sourceJoints[bone];
        if (angles === undefined) {
          if (rowSettled[i] === 1) {
            joints[i] = { bone, flexion: 0, abduction: 0, twist: 0 };
          } else if (standardProjection) {
            joints[i] = {
              bone,
              flexion: zeroF[i]!,
              abduction: zeroA[i]!,
              twist: zeroT[i]!,
            };
          } else {
            const clamped: IAutoMovieJointPose = projectValues(bone, 0, 0, 0);
            joints[i] = {
              bone,
              flexion: clamped.flexion ?? 0,
              abduction: clamped.abduction ?? 0,
              twist: clamped.twist ?? 0,
            };
          }
          continue;
        }
        const flexion: number = angles[0];
        const abduction: number = angles[1];
        const twist: number = angles[2];
        if (rowSettled[i] === 1) {
          joints[i] = { bone, flexion, abduction, twist };
        } else if (standardProjection) {
          const entry: IAutoMovieJointPose = {
            bone,
            flexion,
            abduction,
            twist,
          };
          const clamped: IAutoMovieJointPose = projectJoint(entry);
          joints[i] =
            clamped === entry
              ? entry
              : {
                  bone,
                  flexion: clamped.flexion ?? 0,
                  abduction: clamped.abduction ?? 0,
                  twist: clamped.twist ?? 0,
                };
        } else {
          const clamped: IAutoMovieJointPose = projectValues(
            bone,
            flexion,
            abduction,
            twist,
          );
          joints[i] = {
            bone,
            flexion: clamped.flexion ?? 0,
            abduction: clamped.abduction ?? 0,
            twist: clamped.twist ?? 0,
          };
        }
      }
      return {
        skeleton: skeletonId,
        root: AutoMovieEngineTransform.of({ ...posture.root }, rotation),
        joints,
      };
    } finally {
      if (ownShared) {
        for (let i: number = 0; i < resetCount; ++i)
          sharedJoints[resetBones[i]!] = undefined;
        busy = false;
      }
    }
  };
}

/** Reuse immutable per-body direct-frame output tables across performers. */
function readDirectFrameLayout(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
): IDirectFrameLayout {
  let cache: IBodyDirectFrameCache | undefined =
    BODY_DIRECT_FRAME_CACHE.get(body);
  if (
    cache === undefined ||
    cache.skeleton !== body.skeleton ||
    cache.topology !== body.topology ||
    cache.settled !== body.settled ||
    cache.projection !== body.projection ||
    cache.projectionJoints !== body.projection.joints ||
    cache.projectionJointsValues !== body.projection.joints.values ||
    cache.projectionValues !== body.projection.values
  ) {
    cache = {
      skeleton: body.skeleton,
      topology: body.topology,
      settled: body.settled,
      projection: body.projection,
      projectionJoints: body.projection.joints,
      projectionJointsValues: body.projection.joints.values,
      projectionValues: body.projection.values,
      reachable: new Set(body.topology.reachableBones),
      settledSet: new Set(body.settled),
      layouts: new Map<string, IDirectFrameLayout>(),
    };
    BODY_DIRECT_FRAME_CACHE.set(body, cache);
  }
  const key: string = requested.join(",");
  let layout: IDirectFrameLayout | undefined = cache.layouts.get(key);
  if (layout !== undefined) return layout;
  const output: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
  for (let i: number = 0; i < requested.length; ++i) {
    const bone: AutoMovieHumanoidBone = requested[i]!;
    if (cache.reachable.has(bone)) include(body, output, bone);
  }
  const { id, bones }: IAutoMovieMotionHumanBody["skeleton"] = body.skeleton;
  const projectValues: IAutoMovieClampPose.IJoints["values"] =
    body.projection.joints.values;
  const standardProjection: boolean =
    body.projection.joints.values === body.projection.values;
  const rowBones: AutoMovieHumanoidBone[] = [];
  const rowSettledList: number[] = [];
  for (let i: number = 0; i < bones.length; ++i) {
    const bone: AutoMovieHumanoidBone = bones[i]!.bone;
    if (output.has(bone)) {
      rowBones.push(bone);
      rowSettledList.push(cache.settledSet.has(bone) ? 1 : 0);
    }
  }
  const rowCount: number = rowBones.length;
  const rowSettled: Uint8Array = Uint8Array.from(rowSettledList);
  const zeroF: Float64Array = new Float64Array(rowCount);
  const zeroA: Float64Array = new Float64Array(rowCount);
  const zeroT: Float64Array = new Float64Array(rowCount);
  if (standardProjection) {
    for (let i: number = 0; i < rowCount; ++i) {
      if (rowSettled[i] === 1) continue;
      const clamped: IAutoMovieJointPose = projectValues(rowBones[i]!, 0, 0, 0);
      zeroF[i] = clamped.flexion ?? 0;
      zeroA[i] = clamped.abduction ?? 0;
      zeroT[i] = clamped.twist ?? 0;
    }
  }
  layout = {
    skeletonId: id,
    output,
    rowBones,
    rowCount,
    rowSettled,
    standardProjection,
    projectJoint: body.projection.joints,
    projectValues,
    zeroF,
    zeroA,
    zeroT,
  };
  cache.layouts.set(key, layout);
  return layout;
}

/**
 * Bind an in-place world-space limb writer for `prepareDirectHumanFrame`, which
 * owns its transient posture dictionary exclusively.
 */
function prepareDirectLimbApply(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedLimb,
  reads: ReadonlySet<AutoMovieHumanoidBone>,
): (t: number, posture: IAutoMovieMotionHumanPosture) => void {
  const { lower, effector }: IAutoMoviePlantChain = body.chains[track.limb]!.chain;
  if (!reads.has(effector))
    return prepareWritePreparedLimbPrefix(body, track, reads.has(lower));
  const write: ReturnType<typeof prepareWritePreparedLimb> = prepareWritePreparedLimb(
    body,
    track,
  );
  return (t: number, posture: IAutoMovieMotionHumanPosture): void =>
    write(t, EMPTY_INPUTS, posture);
}
