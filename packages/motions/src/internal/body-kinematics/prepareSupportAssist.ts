import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionMeeting,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SUPPORT_ASSIST_CONTACTS } from "../locomotion/SUPPORT_ASSIST_CONTACTS";
import { prepareMotionMeetingPlace } from "../meeting-timing/prepareMotionMeetingPlace";
import type { GripPoint } from "./prepare-support-assist/GripPoint";
import type {
  OptionalGripReader,
} from "./prepare-support-assist/OptionalGripReader";
import type { Phase } from "./prepare-support-assist/Phase";
import { kind } from "./prepare-support-assist/kind";

/**
 * The synchronized grip's point at the current support key.
 * Parameter context: The support action's context.
 * Returns: The grip reader of a contact, then of a phase, if assistance is
 * authored.
 */
export function prepareSupportAssist(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
): OptionalGripReader {
  const assist: IAutoMovieMotionHumanSupport.IAssist | undefined =
    context.params.assist;
  if (assist === undefined) return undefined;
  const meeting: IAutoMovieMotionMeeting = context.meeting(
    kind(assist.hand),
    assist.role,
    {
      role: assist.role === "helper" ? "helped" : "helper",
      subject: assist.partner,
    },
  );
  const hand: IAutoMovieMotionHumanSupport.Part = `${assist.hand}Hand`;
  const keys: readonly IAutoMovieVector3[] = SUPPORT_ASSIST_CONTACTS.map(
    (phase: Phase): IAutoMovieVector3 =>
      prepareMotionMeetingPlace(meeting, phase)(context.entry.posture).point,
  );
  const last: number = keys.length - 1;
  const segments: readonly ReturnType<
    typeof AutoMovieEngineVector3.prepareLerp
  >[] = keys
    .slice(0, last)
    .map(
      (
        key: IAutoMovieVector3,
        index: number,
      ): ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =>
        AutoMovieEngineVector3.prepareLerp(key, keys[index + 1]!),
    );
  return (
    contact: IAutoMovieMotionHumanSupport.IContact,
  ): ((phase: number) => GripPoint) => {
    if (
      contact.part !== hand ||
      contact.kind !== "grip" ||
      contact.target === "on" ||
      contact.target?.kind !== "person" ||
      contact.target.subject !== assist.partner
    )
      return (): undefined => undefined;
    return (phase: number): GripPoint => {
      const before: number = Math.floor(phase);
      return phase === before || before < 0 || before >= last
        ? keys[before]
        : segments[before]!(phase - before);
    };
  };
}
