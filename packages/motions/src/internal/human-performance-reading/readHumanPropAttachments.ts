import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

import { findHumanProp } from "../action-placement";
import { prepareGuideHumanSharedCarry } from "../assisted-transitions/prepareGuideHumanSharedCarry";
import { continuesHumanDrive } from "../object-articulation/continuesHumanDrive";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareSelectHumanFlight } from "../prop-custody/prepareSelectHumanFlight";

/** Partition a settled prop at changes of carrier, independently of the film rate. */
export function readHumanPropAttachments(
  self: IHumanPerformanceState,
  subject: string,
): IAttachment[] {
  const state = findHumanProp(self, subject);
  if (
    !state?.grips?.length ||
    !state.custody ||
    state.prop.motion !== undefined
  )
    return [];
  const cuts: Set<number> = new Set([0, self.end]);
  function cut(t: number): void {
    if (t > 0 && t < self.end) cuts.add(t);
  }
  for (
    const span of
    [...state.grips, ...state.sharedCarry, ...(state.driven?.spans() ?? [])]
  ) {
    cut(span.start);
    cut(span.end);
  }
  const flights = state.flights();
  const flying = state.activeFlight ?? prepareSelectHumanFlight(flights, true);
  for (const flight of flights) {
    cut(flight.launch);
    if (flight.supersededAt !== undefined) cut(flight.supersededAt);
  }
  const guide = prepareGuideHumanSharedCarry(state.sharedCarry);
  const times: number[] = [...cuts].sort((a, b) => a - b);
  const spans: IAttachment[] = [];
  for (let i = 1; i < times.length; ++i) {
    const start: number = times[i - 1]!;
    const end: number = times[i]!;
    // All changes of ownership are cuts. One interior lookup identifies
    // the writer over the open interval without changing endpoint ties.
    const time: number = start + (end - start) / 2;
    const drive = state.driven?.at(time);
    if (drive && time < drive.end) continue;
    const has = state.custody(time, false);
    const grip: IAutoMovieMotionHumanPerformanceState.IGrip | undefined = has.active;
    if (!grip || grip.mount || grip.materialParticle !== undefined) continue;
    const settled: number = drive?.end ?? -Infinity;
    if (flying(time, Math.max(settled, has.since))) continue;
    const shared = guide(time, has);
    if (shared && shared.start >= settled) continue;
    if (drive && grip.start < settled && !continuesHumanDrive(grip, drive))
      continue;
    spans.push({
      start, end, subject: grip.subject,
      bone: grip.bone ?? `${grip.side}Hand`,
      moving: grip.inHand !== undefined || grip.arrives !== undefined ||
        has.steady !== undefined || state.tethered.length !== 0,
    });
  }
  return spans;
}

interface IAttachment {
  start: number;
  end: number;
  subject: string;
  bone: AutoMovieHumanoidBone;
  moving: boolean;
}
