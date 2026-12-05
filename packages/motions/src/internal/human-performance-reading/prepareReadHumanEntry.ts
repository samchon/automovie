import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMoviePoseRig,
  IAutoMoviePoseState,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { orderHumanTracks } from "../part-composition/orderHumanTracks";
import { prepareHumanBaseAfter } from "../law/prepareHumanBaseAfter";
import { HUMAN_BONES_FEET } from "../body-kinematics/HUMAN_BONES_FEET";
import { humanRig } from "../body-kinematics/humanRig";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { prepareContinueHumanFrame } from "../frame-composition/prepareContinueHumanFrame";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { prepareReadHumanEntryPosture } from "../part-composition/prepareReadHumanEntryPosture";
import { prepareReadHumanSupports } from "../human-contact-windows/prepareReadHumanSupports";
import { STEP as HUMAN_SEGMENT_CLOCK_STEP } from "../action-placement/human-segment-clock/STEP";
import type { IContinued as IPrepareContinueHumanFrameContinued } from "../frame-composition/prepare-continue-human-frame/IContinued";
import type { Samples as PrepareContinueHumanFrameSamples } from "../frame-composition/prepare-continue-human-frame/Samples";

/**
 * The state an action enters from at a film second: the pose its performer
 * shows there, with the one-sided rates of the motion it leaves, and the
 * posture a following action carries, its goals included, without the native
 * breath, which is evaluated on the film clock when the pose is shown.
 *
 * Its rates are read on the leaving action's fits continued from the entry's
 * (`prepareContinueHumanFrame`) to the tolerance the cut's inertialization asks over
 * `blend`, the reading the cut's offset takes too; a body with no previous
 * action, or one entered over it, reads its samples as shown.
 */
export function prepareReadHumanEntry(
  person: IAutoMovieMotionHumanSegment.IPerson,
  previous: IAutoMovieMotionHumanSegment | undefined,
): (
  t: number,
  blend?: number,
) => IAutoMovieMotionHumanEntryState {
  const body: IAutoMovieMotionHumanBody = person.performer.body;
  const step: number = HUMAN_SEGMENT_CLOCK_STEP;
  const rig: IAutoMoviePoseRig = humanRig(body);
  const posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    preparePosedHumanFrame(body);
  const supportsAt: ReturnType<typeof prepareReadHumanSupports> =
    prepareReadHumanSupports(previous);
  const holdsAt: ReturnType<typeof prepareHeld> = prepareHeld(person.holds);
  const sampled: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareSamplePoseVelocity
  > = AutoMovieEngineMotionSampling.prepareSamplePoseVelocity(
    AutoMovieEngineKinematics.preparePoseJointCodec(rig),
    step,
    "before",
  );
  const feetOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_FEET,
  );
  const left: ReturnType<typeof prepareFoot> = prepareFoot("left", step);
  const right: ReturnType<typeof prepareFoot> = prepareFoot("right", step);
  if (previous === undefined) {
    const pose: IAutoMoviePose = person.standing;
    const feet: IAutoMovieResolvedBones = feetOf(pose);
    const bones: readonly IAutoMovieResolvedBones[] = [feet, feet, feet];
    return (t: number): IAutoMovieMotionHumanEntryState => {
      const state: IAutoMoviePoseState = sampled((): IAutoMoviePose => pose, t);
      const supports: IAutoMovieMotionHumanEntryState.ISupport[] =
        supportsAt(t);
      return {
        time: t,
        pose: state.pose,
        velocity: state.velocity,
        acceleration: AutoMovieEngineVector3.create(),
        posture: person.initial,
        feet: {
          left: left(feet, bones, supports),
          right: right(feet, bones, supports),
        },
        supports,
        base: { kind: "standing" },
        ...holdsAt(t),
      };
    };
  }
  // The action left is read itself, before its entry and past its end alike.
  const { read: action }: IAutoMovieMotionHumanComposed = previous.composed;
  const postureAt: ReturnType<typeof prepareEntryPosture> =
    prepareEntryPosture(person, previous);
  const base: ReturnType<typeof prepareHumanBaseAfter> = prepareHumanBaseAfter({
    declared: previous.motion.ends,
  });
  const { offset: start }: IAutoMovieMotionHumanSegment = previous;
  const { end: duration } = previous.motion;
  const from: Omit<
    NonNullable<IAutoMovieMotionHumanEntryState["from"]>,
    "share"
  > = {
    name: previous.name,
    family: previous.motion.family ?? previous.name,
    params: previous.params,
    motion: previous.motion,
    offset: start,
  };
  const entered: IAutoMovieMotionHumanBase = previous.context.entry.base;
  const shown: ReturnType<typeof prepareShown> = prepareShown(
    action,
    posed,
    step,
    rig,
  );
  const continued: ReturnType<typeof prepareContinueHumanFrame> =
    prepareContinueHumanFrame(
      (
        t: number,
        near?: IAutoMovieMotionHumanComposed.INear,
      ): IAutoMovieMotionHumanComposed.IShown => action(t, undefined, near),
      posed,
      "before",
      rig,
    );
  return (t: number, blend?: number): IAutoMovieMotionHumanEntryState => {
    const read: IPrepareContinueHumanFrameContinued =
      blend === undefined || blend === 0 ? shown(t) : continued(t, blend);
    const { state, samples }: IPrepareContinueHumanFrameContinued = read;
    const instant: IAutoMovieResolvedBones = feetOf(state.pose);
    const feet: readonly IAutoMovieResolvedBones[] = samples.map(
      (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
        pose === state.pose ? instant : feetOf(pose),
    );
    const supports: IAutoMovieMotionHumanEntryState.ISupport[] = supportsAt(t);
    const share: number = (t - start) / duration;
    return {
      time: t,
      pose: state.pose,
      velocity: state.velocity,
      acceleration: second(
        samples.map(
          (pose: IAutoMoviePose): IAutoMovieVector3 => pose.root!.translation,
        ),
        step,
      ),
      posture: postureAt(t) ?? read.posture,
      feet: {
        left: left(instant, feet, supports),
        right: right(instant, feet, supports),
      },
      supports,
      base: base({ entered, supports, ratio: share }),
      ...holdsAt(t),
      from: { ...from, share: Math.min(1, Math.max(0, share)) },
    };
  };
}

/**
 * The state a body leaves an action in, read from its poses as shown, each
 * sample read once, with the overlays that end at the second handing their
 * channels on there.
 */
function prepareShown(
  action: IAutoMovieMotionHumanComposed["read"],
  posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose,
  step: number,
  rig: IAutoMoviePoseRig,
): (t: number) => IPrepareContinueHumanFrameContinued {
  const far: number = 2 * step;
  const sampled: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareSamplePoseVelocity
  > = AutoMovieEngineMotionSampling.prepareSamplePoseVelocity(
    AutoMovieEngineKinematics.preparePoseJointCodec(rig),
    step,
    "before",
  );
  return (t: number): IPrepareContinueHumanFrameContinued => {
    const instant: IAutoMovieMotionHumanComposed.IShown = action(
      t,
      undefined,
      undefined,
      t,
    );
    const samples: PrepareContinueHumanFrameSamples = [
      posed(instant.posture),
      posed(action(t - step, undefined, undefined, t).posture),
      posed(action(t - far, undefined, undefined, t).posture),
    ];
    return {
      state: sampled(
        (at: number): IAutoMoviePose =>
          at === t ? samples[0] : at === t - step ? samples[1] : samples[2],
        t,
      ),
      samples,
      posture: instant.posture,
    };
  };
}

/**
 * The posture an action goes on with, its goals included, under the person's
 * layers but the breath; none for an action without a posture of its own.
 */
function prepareEntryPosture(
  person: IAutoMovieMotionHumanSegment.IPerson,
  previous: IAutoMovieMotionHumanSegment,
): (t: number) => IAutoMovieMotionHumanPosture | undefined {
  const track: IAutoMovieMotionHumanPreparedPosture | undefined =
    previous.motion.tracks.find(
      (
        each: IAutoMovieMotionHumanPreparedTrack,
      ): each is IAutoMovieMotionHumanPreparedPosture =>
        each.type === "posture",
    );
  if (track === undefined) return (): undefined => undefined;
  const readPosture: ReturnType<typeof prepareReadHumanEntryPosture> =
    prepareReadHumanEntryPosture(person.performer.body, previous, track);
  const layers: readonly IAutoMovieMotionHumanSegment.ILayered[] =
    person.layers.filter(
      ({ layer }: IAutoMovieMotionHumanSegment.ILayered): boolean =>
        layer.name !== BREATH,
    );
  if (layers.length === 0) return readPosture;
  // The layers are laid over the posture itself, whose goals stay open.
  const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts(
    layers.map(
      ({
        part,
      }: IAutoMovieMotionHumanSegment.ILayered): IAutoMovieMotionHumanPreparedPart =>
        part,
    ),
  );
  const lay: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareSample> =
    AutoMovieMotionHumanEvaluator.prepareSample(
      person.performer.body,
      {
        ...joined,
        end: Infinity,
        interrupts: {},
        tracks: orderHumanTracks(joined.tracks, joined.inputs),
      },
      false,
    );
  const { context }: IAutoMovieMotionHumanSegment = previous;
  const inputs: readonly ReturnType<typeof prepareHumanFrame>[] =
    joined.inputs.map(
      (
        input: IAutoMovieMotionHumanPreparedInput,
      ): ReturnType<typeof prepareHumanFrame> =>
        prepareHumanFrame(context, input.target, input.delay),
    );
  return (t: number): IAutoMovieMotionHumanPosture => {
    const read: IAutoMovieMotionHumanPosture = readPosture(t);
    function before(): IAutoMovieMotionHumanPosture {
      return read;
    }
    return {
      ...lay(
        t,
        inputs.map(
          (
            frame: ReturnType<typeof prepareHumanFrame>,
          ): IAutoMovieMotionFrameSample =>
            frame(before).sample(t - context.offset),
        ),
        undefined,
        read,
      ).posture,
      limbs: read.limbs,
    };
  };
}

/**
 * The props in each hand at a second, with their grip sites and uses.
 */
function prepareHeld(
  holds: readonly IAutoMovieMotionHumanSegment.IHeld[],
): (t: number) => HeldEntry {
  return (t: number): HeldEntry => {
    const taken: Partial<Record<AutoMovieHumanSide, string>> = {};
    let sites: IAutoMovieMotionHumanEntryState["holdSites"];
    const uses: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanGraspUse.IUse>
    > = {};
    for (const hold of holds) {
      if (t < hold.start || hold.end <= t) continue;
      taken[hold.side] = hold.prop;
      (sites ??= {})[hold.side] = {
        ...(hold.site === undefined ? {} : { site: hold.site }),
        ...(hold.grip === undefined ? {} : { grip: hold.grip }),
        ...(hold.axialRoll === undefined ? {} : { axialRoll: hold.axialRoll }),
      };
      if (hold.use !== undefined) uses[hold.side] = hold.use;
    }
    return {
      holds: taken,
      ...(sites === undefined ? {} : { holdSites: sites }),
      uses,
    };
  };
}

type HeldEntry = Pick<
  IAutoMovieMotionHumanEntryState,
  "holds" | "holdSites" | "uses"
>;

/**
 * One foot's place on the pose shown, and its one-sided rates over three
 * frames, newest first.
 */
function prepareFoot(
  side: AutoMovieHumanSide,
  step: number,
): (
  shown: IAutoMovieResolvedBones,
  frames: readonly IAutoMovieResolvedBones[],
  supports: readonly IAutoMovieMotionHumanEntryState.ISupport[],
) => IAutoMovieMotionHumanEntryState.IFoot {
  const part: "leftFoot" | "rightFoot" = `${side}Foot`;
  const index: number = AutoMovieEngineBoneIndex[part];
  return (
    shown: IAutoMovieResolvedBones,
    frames: readonly IAutoMovieResolvedBones[],
    supports: readonly IAutoMovieMotionHumanEntryState.ISupport[],
  ): IAutoMovieMotionHumanEntryState.IFoot => {
    const here: IAutoMovieResolvedBone = shown[index]!;
    const bones: readonly IAutoMovieResolvedBone[] = frames.map(
      (frame: IAutoMovieResolvedBones): IAutoMovieResolvedBone =>
        frame[index]!,
    );
    const places: readonly IAutoMovieVector3[] = bones.map(
      (bone: IAutoMovieResolvedBone): IAutoMovieVector3 => bone.worldPosition,
    );
    const turns: readonly IAutoMovieVector3[] = bones.map(
      (bone: IAutoMovieResolvedBone): IAutoMovieVector3 =>
        AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
          AutoMovieEngineQuaternion.multiply(
            bone.worldRotation,
            AutoMovieEngineQuaternion.inverse(bones[0]!.worldRotation),
          ),
        ),
    );
    return {
      ankle: here.worldPosition,
      rotation: here.worldRotation,
      planted: supports.some(
        (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          support.part === part &&
          (support.kind === "plant" || support.kind === "pivot"),
      ),
      velocity: first(places, step),
      acceleration: second(places, step),
      spin: first(turns, step),
    };
  };
}

/**
 * The one-sided first difference of three samples, newest first.
 */
function first(
  samples: readonly IAutoMovieVector3[],
  step: number,
): IAutoMovieVector3 {
  function rate(axis: "x" | "y" | "z"): number {
    return (
      (3 * samples[0]![axis] - 4 * samples[1]![axis] + samples[2]![axis]) /
      (2 * step)
    );
  }
  return { x: rate("x"), y: rate("y"), z: rate("z") };
}

/**
 * The one-sided second difference of three samples, newest first.
 */
function second(
  samples: readonly IAutoMovieVector3[],
  step: number,
): IAutoMovieVector3 {
  function bend(axis: "x" | "y" | "z"): number {
    return (
      (samples[0]![axis] - 2 * samples[1]![axis] + samples[2]![axis]) /
      (step * step)
    );
  }
  return { x: bend("x"), y: bend("y"), z: bend("z") };
}

/**
 * The native breath's layer, which an entry's posture leaves out.
 */
const BREATH: string = "breath";
