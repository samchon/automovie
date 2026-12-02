import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPianoPerformance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPropDrive,
} from "@automovie/interface";

import { pianoPedal } from "./pianoPedal";
import { pianoScore } from "./pianoScore";

/*
 * Play a keyboard score while the right foot works the damper pedal. Both parts
 * start on the same seated pose. The pedal owns the right leg and its contact
 * schedule, while the score writes the hands. Keys and pedal retain their
 * authored timing even when one part is shorter.
 */
export const pianoPerformance: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPianoPerformance> =
  {
    name: "pianoPerformance",
    interrupts: {},
    plan,
  };

/*
 * Join the two parts without adding a second transition or moving the bench.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPianoPerformance>,
): IAutoMovieMotionHumanActionPlan {
  const { prop, notes, pedal } = context.params;
  const keyboard: IAutoMovieMotionHumanActionPlan = pianoScore.plan({
    ...context,
    params: { prop, notes },
  });
  const foot: IAutoMovieMotionHumanActionPlan = pianoPedal.plan({
    ...context,
    params: { ...pedal, prop },
  });
  const duration: number = Math.max(keyboard.end, foot.end);
  const events: IAutoMovieMotionEvent[] = [keyboard, foot].flatMap((part) =>
    part.events.map((event) => ({
      ...event,
      ratio: event.ratio * (part.end / duration),
    })),
  );
  const drives: IAutoMovieMotionPropDrive[] = [keyboard, foot].flatMap((part) =>
    (part.drives ?? []).map((drive) => ({
      ...drive,
      start: drive.start * (part.end / duration),
      end: drive.end * (part.end / duration),
    })),
  );
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...keyboard.contacts.filter((contact) => contact.part !== "rightFoot"),
    ...foot.contacts
      .filter((contact) => contact.part === "rightFoot")
      .map((contact) => ({
        ...contact,
        start: contact.start * (foot.end / duration),
        end: contact.end === 1 ? 1 : contact.end * (foot.end / duration),
      })),
  ];
  return {
    ...keyboard,
    end: duration,
    events: events.sort((a, b) => a.ratio - b.ratio),
    contacts,
    drives,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const hands: IAutoMovieMotionHumanPosture = keyboard.posture(
        Math.min(t, keyboard.end),
      );
      const leg: IAutoMovieMotionHumanPosture = foot.posture(
        Math.min(t, foot.end),
      );
      return {
        ...hands,
        limbs: { ...hands.limbs, rightLeg: leg.limbs.rightLeg },
        joints: { ...hands.joints, rightToes: leg.joints.rightToes },
      };
    },
  };
}
