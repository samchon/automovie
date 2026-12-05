import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanFrame } from "../human-performance-reading/IHumanFrame";
import type { IHumanFramePerson } from "./IHumanFramePerson";
import { preparePosedHumanFrame } from "./preparePosedHumanFrame";
import { prepareReadAuthoredHumanDisplay } from "./prepareReadAuthoredHumanDisplay";
import { prepareReadHumanDisplay } from "./prepareReadHumanDisplay";

/**
 * A person at a film second: what the last action entered shows. It is the only
 * place a performance evaluates a person, and it keeps nothing between reads.
 *
 * Past the end of the person's last action the body holds that action's final
 * pose: the film can outlast it. An action chosen through the entry allowance
 * is shown from its entry, where its transition and its holds apply, never a
 * hair before it.
 */
export function prepareReadHumanFrame(
  person: IHumanFramePerson,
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

/** Read a settled display, making independent public copies of held poses. */
export function prepareReadSettledHumanPose(
  person: IAutoMovieMotionHumanSegment.IPerson,
): (t: number) => IAutoMoviePose {
  return prepareReadAuthoredHumanDisplay(person, undefined, (pose) => pose, (pose) => ({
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
