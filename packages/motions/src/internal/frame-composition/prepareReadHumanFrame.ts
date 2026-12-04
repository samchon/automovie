import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareProjectedHumanFrame } from "../../internal/frame-composition/prepareProjectedHumanFrame";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import type { IHumanFrame } from "../human-performance-reading/IHumanFrame";
import { hasDirectHumanDisplay } from "../human-performance-reading/display/hasDirectHumanDisplay";
import { prepareFindEnteredHumanSegment } from "../action-placement/prepareFindEnteredHumanSegment";
import { preparePosedHumanFrame } from "./preparePosedHumanFrame";

/*
 * A person at a film second: what the last action entered shows. It is the only
 * place a performance evaluates a person, and it keeps nothing between reads.
 *
 * Past the end of the person's last action the body holds that action's final
 * pose: the film can outlast it. An action chosen through the entry allowance
 * is shown from its entry, where its transition and its holds apply, never a
 * hair before it.
 */
export function prepareReadHumanFrame(
  person: IFramePerson,
): (
  t: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
  near?: IAutoMovieMotionHumanComposed.INear,
  entering?: number,
) => IHumanFrame {
  const { body } = person.performer;
  const posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    preparePosedHumanFrame(body);
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of person.standing.joints)
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  const standing: Pick<IHumanFrame, "posture" | "pose"> = {
    posture: { ...person.initial, joints },
    pose: person.standing,
  };
  return prepareReadHumanDisplay(
    person,
    (time, segment, channels, near, entering): IHumanFrame => {
      if (segment === undefined) return { time, ...standing, fits: undefined };
      const { posture, fits }: IAutoMovieMotionHumanComposed.IShown =
        segment.composed.read(time, channels, near, entering);
      return { time, posture, pose: posed(posture), fits };
    },
  );
}

/** Read a settled display's demanded bones on the same clock as its full pose. */
export function prepareReadHumanBones(
  person: IAutoMovieMotionHumanSegment.IPerson,
  requested?: readonly AutoMovieHumanoidBone[],
  resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(
    person.performer.body,
    requested,
  ),
): (t: number) => IAutoMovieResolvedBones {
  return prepareReadAuthoredDisplay(person, requested, resolve, (bones) =>
    bones.map((bone) =>
      bone === undefined
        ? undefined
        : {
            bone: bone.bone,
            localRotation: { ...bone.localRotation },
            worldPosition: { ...bone.worldPosition },
            worldRotation: { ...bone.worldRotation },
          },
    ),
  );
}

/** Read a settled display, making independent public copies of held poses. */
export function prepareReadSettledHumanPose(
  person: IAutoMovieMotionHumanSegment.IPerson,
): (t: number) => IAutoMoviePose {
  return prepareReadAuthoredDisplay(person, undefined, (pose) => pose, (pose) => ({
    ...pose,
    root: pose.root === null
      ? null
      : {
          translation: { ...pose.root.translation },
          rotation: { ...pose.root.rotation },
          scale: { ...pose.root.scale },
        },
    joints: pose.joints.map((joint) => ({ ...joint })),
  }));
}

function prepareReadAuthoredDisplay<Sample>(
  person: IAutoMovieMotionHumanSegment.IPerson,
  requested: readonly AutoMovieHumanoidBone[] | undefined,
  project: (pose: IAutoMoviePose) => Sample,
  copy: (sample: Sample) => Sample,
): (t: number) => Sample {
  const { body } = person.performer;
  const posed = preparePosedHumanFrame(body);
  const settled = person.entered;
  const bindings = new Map<
    IAutoMovieMotionHumanComposed,
    IDisplayBinding<Sample>
  >();
  if (settled !== undefined)
    for (const segment of person.segments) {
      if (
        !hasDirectHumanDisplay(person, segment, {
          start: segment.entryTime,
          end: segment.end,
        }) ||
        segment.motion.launches.length !== 0 ||
        segment.composed.motion.tracks.some(
          (track) => track.type !== "prop" && (
            track.source !== undefined ||
            (track.type === "posture" && (
              track.placed !== undefined ||
              track.preparePlaced !== undefined ||
              track.stop !== undefined ||
              (track.follows?.length ?? 0) !== 0
            ))
          ),
        )
      )
        continue;
      const { composed } = segment;
      const projected = requested === undefined
        ? undefined
        : prepareProjectedHumanFrame(body, composed.motion, requested);
      bindings.set(composed, {
        read: composed.read,
        representative: composed.representative,
        sample: (t) => project(projected === undefined
          ? posed(composed.read(t).posture)
          : projected(t)),
        held: [undefined, undefined],
      });
    }
  return prepareReadHumanDisplay(person, (time, segment, _channels, _near, _entering, held) => {
    if (segment === undefined) return project(person.standing);
    const { composed } = segment;
    const binding = person.ready === undefined && person.entered === settled
      ? bindings.get(composed)
      : undefined;
    if (
      binding?.read !== composed.read ||
      binding.representative !== composed.representative
    )
      return project(posed(composed.read(time).posture));
    if (!held) return binding.sample(time);
    const [first, second] = binding.held;
    if (first?.time === time) return copy(first.sample);
    if (second?.time === time) return copy(second.sample);
    const value: IHeldDisplay<Sample> = {
      time,
      sample: copy(binding.sample(time)),
    };
    binding.held[first === undefined ? 0 : 1] = value;
    return copy(value.sample);
  });
}

interface IDisplayBinding<Sample> {
  readonly read: IAutoMovieMotionHumanComposed["read"];
  readonly representative: IAutoMovieMotionHumanComposed["representative"];
  readonly sample: (t: number) => Sample;
  // An action can retain the still opening and its own held endpoint.
  readonly held: [IHeldDisplay<Sample> | undefined, IHeldDisplay<Sample> | undefined];
}

interface IHeldDisplay<Sample> {
  readonly time: number;
  readonly sample: Sample;
}

/* Bind the display clock, including placement that can settle during a read. */
function prepareReadHumanDisplay<Sample>(
  person: IFramePerson,
  read: (
    time: number,
    segment: IFrameSegment | undefined,
    channels: readonly AutoMovieMotionHumanChannel[] | undefined,
    near: IAutoMovieMotionHumanComposed.INear | undefined,
    entering: number | undefined,
    held: boolean,
  ) => Sample,
): (
  t: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
  near?: IAutoMovieMotionHumanComposed.INear,
  entering?: number,
) => Sample {
  const placed: (t: number) => IFrameSegment | undefined =
    prepareFindEnteredHumanSegment(person.segments);
  return (
    t: number,
    channels?: readonly AutoMovieMotionHumanChannel[],
    near?: IAutoMovieMotionHumanComposed.INear,
    entering?: number,
  ): Sample => {
    const settled: IFramePerson["entered"] = person.entered;
    const entered: (t: number) => IFrameSegment | undefined =
      settled ?? placed;
    const clamped: number = Math.min(
      t,
      person.segments.at(-1)?.end ?? Infinity,
    );
    const at: IFrameSegment | undefined = entered(clamped);
    const shown: number = at?.composed.representative(clamped) ?? clamped;
    person.ready?.(shown);
    const segment: IFrameSegment | undefined =
      settled === undefined
        ? (person.entered ?? placed)(shown)
        : shown === clamped ||
            (at !== undefined && at.entryTime <= shown && shown <= clamped)
          ? at
          : settled(shown);
    const time: number =
      segment === undefined ? shown : Math.max(shown, segment.entryTime);
    return read(time, segment, channels, near, entering, shown < clamped || clamped < t);
  };
}

/** Read a displayed root position without building a canonical pose. */
export function prepareReadHumanPosition(
  person: IFramePerson,
): (t: number) => IAutoMovieVector3 {
  const standing: IAutoMovieVector3 = person.initial.root;
  const channels: readonly AutoMovieMotionHumanChannel[] = ["root"];
  return prepareReadHumanDisplay(person, (time, segment): IAutoMovieVector3 =>
    segment === undefined
      ? standing
      : segment.composed.read(time, channels).posture.root,
  );
}

/* What a read takes of a placed action. */
type IFrameSegment = Pick<
  IAutoMovieMotionHumanSegment,
  "entryTime" | "end" | "composed"
>;

/* What a read takes of a person. */
interface IFramePerson
  extends Pick<
    IAutoMovieMotionHumanSegment.IPerson,
    "performer" | "initial" | "standing" | "ready" | "entered"
  > {
  segments: readonly IFrameSegment[];
}
