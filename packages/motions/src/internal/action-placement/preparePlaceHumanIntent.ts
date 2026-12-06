import type { AutoMovieMotionHumanActionKey, IAutoMovieIntent, IAutoMovieIntentTiming, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanEntryState, IAutoMovieMotionHumanInterruptRow, IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanPlaying, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanSegment, IAutoMovieScheduleEntry } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { BLEND } from "./BLEND";
import type { HumanMeetingIndex } from "../human-performance-reading/human-performance-meeting/HumanMeetingIndex";
import type { ICarrier } from "./ICarrier";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanPlacedPrefix } from "../frame-composition/IHumanPlacedPrefix";
import type { IEntered as IHumanSegmentCutEntered } from "./human-segment-cut/IEntered";
import type { IResult as IPrepareHumanContextResult } from "../human-performance-aim/prepare-human-context/IResult";
import type { IPaced as IPreparePaceHumanMotionPaced } from "./prepare-pace-human-motion/IPaced";
import type { IResults as IPreparePaceHumanMotionResults } from "./prepare-pace-human-motion/IResults";
import type { IPreparedPlacement } from "./IPreparedPlacement";
import { admitHumanEvents } from "../performance-cues/admitHumanEvents";
import { composeHumanPerson } from "../frame-composition/composeHumanPerson";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import { cutHolds as humanPerformanceContactsCutHolds } from "../human-contact-windows/human-performance-contacts/cutHolds";
import { hold as humanPerformanceContactsHold } from "../human-contact-windows/human-performance-contacts/hold";
import { place as humanPerformanceOverlaysPlace } from "../human-performance-reading/human-performance-overlays/place";
import { params as humanPerformanceStyleParams } from "../human-performance-reading/human-performance-style/params";
import { entry as humanSegmentCutEntry } from "./human-segment-cut/entry";
import { provisional as humanSegmentCutProvisional } from "./human-segment-cut/provisional";
import { row as humanSegmentCutRow } from "./human-segment-cut/row";
import { indexPlacedHumanAction } from "./index";
import { placeHumanDrivenProps } from "../object-articulation/placeHumanDrivenProps";
import { prepareAgain } from "./prepareAgain";
import { prepareCarrier } from "./prepareCarrier";
import { prepareHumanContext } from "../human-performance-aim/prepareHumanContext";
import { prepareHumanPlacedTiming } from "../performance-schedule/prepareHumanPlacedTiming";
import { prepareHumanTransition } from "./prepareHumanTransition";
import { prepareLocate } from "./prepareLocate";
import { preparePaceHumanMotion } from "./preparePaceHumanMotion";
import { readHumanPerformancePerson } from "../human-performance-reading/readHumanPerformancePerson";
import { readHumanPlaying } from "../instrument-performance/readHumanPlaying";

/**
 * The schedule's timing of one intent: its template prepared from the state its
 * performer is in, its cut checked against the two motions and its motion added
 * to its performer as data. A trial prepares and returns the timing alone, for
 * an alignment that asks where an event falls.
 * Returns: The timing of the intent at a start, film seconds, which a placement
 * adds to its performer. The schedule resolution may pass the placed prefixes
 * it keeps for its performers. A rejected entry guess truncates the meetings
 * it recorded through the state's meeting index.
 */
export function preparePlaceHumanIntent(
  self: IHumanPerformanceState,
  intent: IAutoMovieIntent,
  entries: readonly IAutoMovieScheduleEntry[],
  trial: boolean,
  meetings: HumanMeetingIndex,
  prefixes?: Map<IAutoMovieMotionHumanSegment.IPerson, IHumanPlacedPrefix>,
): (start: number) => IAutoMovieIntentTiming {
  const person: IAutoMovieMotionHumanSegment.IPerson =
    readHumanPerformancePerson(self, intent.subject);
  const name: AutoMovieMotionHumanActionKey = intent.capability;
  const playing: IAutoMovieMotionHumanPlaying = readHumanPlaying(intent);
  const params: object = humanPerformanceStyleParams(
    name,
    playing.params,
    person.performer.style,
  );
  const over: boolean = intent.parameters?.over === true;
  const pace: ReturnType<
    typeof preparePaceHumanMotion<IAutoMovieMotionHumanPrepared>
  > = preparePaceHumanMotion(playing.template);
  const locate: ReturnType<typeof prepareLocate> = prepareLocate(self, intent);
  return (start: number): IAutoMovieIntentTiming => {
    let before: IAutoMovieScheduleEntry | undefined;
    for (let i: number = entries.length - 1; i >= 0; --i) {
      const entry: IAutoMovieScheduleEntry = entries[i]!;
      if (entry.subject !== intent.subject || self.riding[entry.index] === true)
        continue;
      before = entry;
      break;
    }
    const { previous, admit, entry }: ICarrier = prepareCarrier(
      self,
      person,
      intent,
      before,
      over,
    )(start);
    admit(start);
    function prepared(
      blend: number | undefined,
      results?: IPreparePaceHumanMotionResults,
    ): IPreparedPlacement {
      const entered: IAutoMovieMotionHumanEntryState = entry(start, blend);
      const { context, rebase, settle }: IPrepareHumanContextResult = prepareHumanContext(
        self,
        {
          intent,
          person,
          playing,
          params,
          entry: entered,
          start,
          entries,
          previous,
          over,
          meetings,
        },
      );
      return { ...pace(context, results), rebase, settle };
    }
    function entering({
      accepts,
      family,
    }: Pick<
      IAutoMovieMotionHumanPrepared,
      "accepts" | "family"
    >): IHumanSegmentCutEntered {
      return {
        subject: intent.subject,
        previous,
        before,
        name,
        start,
        accepts: accepts ?? {},
        family: family ?? name,
      };
    }

    // The entry is read to the blend of the cut as the action left names it,
    // and again where the entered motion's own table names another one.
    const recorded: number = meetings.records.length;
    const timings: number = self.timings.length;
    const asked: number | undefined = over
      ? undefined
      : (humanSegmentCutProvisional(entering({}))?.blend ?? BLEND);
    const guess: IPreparedPlacement = prepared(asked);
    if (over && guess.motion.overlay !== true)
      throw new AutoMovieMotionHumanRefusal({
        kind: "channel",
        axis: "over",
        value: name,
        reason: `${name} moves the whole body, so it cannot be performed over another action`,
        fix: `perform ${name} as an action of its own`,
      });
    const cut: IAutoMovieMotionHumanInterruptRow | undefined = over
      ? undefined
      : trial
        ? humanSegmentCutProvisional(entering(guess.motion))
        : humanSegmentCutRow(entering(guess.motion));
    const blend: number | undefined = over ? undefined : (cut?.blend ?? BLEND);
    function again(): IPreparedPlacement {
      meetings.truncate(recorded);
      self.timings.length = timings;
      return prepared(blend, guess.results);
    }
    const first: IPreparedPlacement =
      blend === asked ? guess : again();
    const firstEntry: number =
      cut === undefined ? 0 : humanSegmentCutEntry(first.motion, cut);
    // A cut that enters within the action puts its time zero before the cut, and
    // the action is prepared again there.
    const { context, motion, results }: IPreparePaceHumanMotionPaced =
      firstEntry > 0
        ? pace(first.rebase(first.context, start - firstEntry), first.results)
        : first;
    admitHumanEvents(name, motion);
    const entrySecond: number =
      motion === first.motion || cut === undefined
        ? firstEntry
        : humanSegmentCutEntry(motion, cut);
    const timing: IAutoMovieIntentTiming =
      prepareHumanPlacedTiming(motion)(entrySecond);
    if (trial) return timing;

    // An action aligned into its performer's previous one ends that one where
    // it starts, as the cut the motions just allowed.
    const truncated: boolean =
      !over && previous !== undefined && start < previous.end - 1e-9;
    if (truncated && previous !== undefined) {
      previous.end = start;
      self.clipped[previous.entry] = start;
      humanPerformanceContactsCutHolds(person, previous.entry, start);
    }
    const located: ReturnType<typeof locate> = locate();
    const origin: number = start - entrySecond;
    const placedContext: IAutoMovieMotionHumanActionContext = first.rebase(
      context,
      origin,
    );
    const bare: Omit<IAutoMovieMotionHumanSegment, "composed"> = {
      index: over ? person.overlays.length : person.segments.length,
      entry: entries.length,
      id: intent.anchor ?? name,
      name,
      params,
      context: placedContext,
      motion: located(motion),
      offset: origin,
      entryTime: start,
      end: start + timing.duration,
      stops: [],
      prepare: prepareAgain(
        first.settle,
        playing,
        placedContext,
        motion,
        located,
        results,
      ),
    };
    placeHumanDrivenProps(self, bare);
    const segment: IAutoMovieMotionHumanSegment = Object.assign(bare, {
      composed: composeHumanSegment(person, bare),
    });
    const carrier: IAutoMovieMotionHumanSegment | undefined = over
      ? previous
      : undefined;
    if (carrier !== undefined)
      humanPerformanceOverlaysPlace(self, person, carrier, segment);
    else {
      if (previous !== undefined)
        segment.transition = prepareHumanTransition(
          person,
          previous,
          segment,
          cut,
        );
      humanPerformanceContactsHold(person, segment, false);
      person.segments.push(segment);
    }
    const anchor:
      | IAutoMovieMotionHumanPerformanceState.IPlacedSubject
      | undefined =
      intent.anchor === undefined
        ? undefined
        : Object.assign(segment, { subject: intent.subject });
    if (anchor !== undefined) self.anchors.push(anchor);
    indexPlacedHumanAction(
      self,
      person,
      segment,
      carrier !== undefined,
      anchor,
    );
    composeHumanPerson(
      person,
      !over && !truncated && previous === person.segments.at(-2),
      prefixes,
    );
    return timing;
  };
}
