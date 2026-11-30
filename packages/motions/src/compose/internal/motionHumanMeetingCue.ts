import type {
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";

/*
 * `AutoMovieMotionHumanMeeting.cue`: a part that gives an entity one cue at
 * an instant of the act, which the performance publishes on the entity's cue
 * track before the entity's law plans.
 */
export function motionHumanMeetingCue(
  props: IAutoMovieMotionHumanMeeting.ICue,
): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: [],
    modifiers: [],
    events: [],
    claims: [],
    defaults: [],
    leans: [],
    attachments: [],
    cues: [
      {
        entity: props.entity,
        name: props.name,
        seconds: props.phases.at(props.at),
      },
    ],
  };
}
