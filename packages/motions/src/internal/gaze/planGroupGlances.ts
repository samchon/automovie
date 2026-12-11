import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
} from "@automovie/interface";

import { planGlances } from "./planGlances";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Bind the face each group member attends to in every authored span.
 *
 * Restores the role routing in `18f0a3757^`'s `conversationGroupGaze.ts`.
 * Auer (2018, doi:10.1075/ais.10.09aue) describes addressee-directed speaker
 * gaze. Holler and Kendrick (2015, doi:10.3389/fpsyg.2015.00098) describe how
 * unaddressed listeners retain access to the speaker. The authored span
 * boundary sets the shift time in this plan.
 */
export function planGroupGlances(
  props: IAutoMovieMotionHumanConversation.IGroupGaze,
): IAutoMovieMotionHumanGaze.ILayer[] {
  const { subject, participants, turns, random, eyes } = props;
  const roster: ReadonlySet<string> = new Set(participants);
  if (roster.size !== participants.length || roster.has(""))
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "participants",
      value: participants.join(", "),
      reason: "conversation participant ids must be distinct and nonempty",
      fix: "list each named participant once",
    });

  function admit(axis: string, member: string): void {
    if (roster.has(member)) return;
    throw createHumanMotionAbort({
      kind: "participant",
      axis,
      value: member,
      reason: "the subject is outside the conversation roster",
      fix: "choose a subject from the participant roster",
    });
  }

  admit("subject", subject);
  HumanMotionBound.above("eyes", eyes, 0, "m");
  const partners: Map<IAutoMovieMotionHumanConversation.ITurn, string> = new Map();
  for (const turn of turns) {
    admit("turns.speaker", turn.speaker);
    admit("turns.addressee", turn.addressee);
    if (turn.speaker === turn.addressee)
      throw createHumanMotionAbort({
        kind: "parameter",
        axis: "turns.addressee",
        value: turn.addressee,
        reason: "a speaker must address another participant",
        fix: "name a different group member as the addressee",
      });
    partners.set(
      turn,
      turn.speaker === subject ? turn.addressee : turn.speaker,
    );
  }

  let previousEnd: number = 0;
  return planGlances({
    subject,
    turns,
    random,
    eyes,
    release: true,
    partner: (turn: IAutoMovieMotionHumanConversation.ITurn): string => {
      HumanMotionBound.least(
        "turns.start",
        turn.start,
        previousEnd,
        "s",
      );
      previousEnd = turn.end;
      return partners.get(turn)!;
    },
  });
}
