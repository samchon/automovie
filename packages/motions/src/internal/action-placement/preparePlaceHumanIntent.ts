import type {
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanOverlayChannels } from "../action-channels/humanOverlayChannels";
import type { IHumanPlacedPrefix } from "../frame-composition/IHumanPlacedPrefix";
import { composeHumanPerson } from "../frame-composition/composeHumanPerson";
import { HUMAN_PLACEMENT_BASIS, prepareHumanPlacementBasis } from "../frame-composition/humanPlacementBasis";
import type { IHumanPlacementBasisContext } from "../frame-composition/humanPlacementBasis";
import { hold as humanPerformanceContactsHold } from "../human-contact-windows/human-performance-contacts/hold";
import type { IResult as IPrepareHumanContextResult } from "../human-performance-aim/prepare-human-context/IResult";
import { prepareHumanContext } from "../human-performance-aim/prepareHumanContext";
import type { HumanMeetingIndex } from "../human-performance-reading/human-performance-meeting/HumanMeetingIndex";
import { requireUnclaimed } from "../human-performance-reading/human-performance-overlays/requireUnclaimed";
import { place as humanPerformanceOverlaysPlace } from "../human-performance-reading/human-performance-overlays/place";
import { requireYielded } from "../human-performance-reading/human-performance-overlays/requireYielded";
import { params as humanPerformanceStyleParams } from "../human-performance-reading/human-performance-style/params";
import { prepareReadHumanEntry } from "../human-performance-reading/prepareReadHumanEntry";
import { readHumanPerformancePerson } from "../human-performance-reading/readHumanPerformancePerson";
import { recordHumanRefusal } from "../human-refusal-diagnostics/recordHumanRefusal";
import { readHumanPlaying } from "../instrument-performance/readHumanPlaying";
import { placeHumanDrivenProps } from "../object-articulation/placeHumanDrivenProps";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import { admitHumanEvents } from "../performance-cues/admitHumanEvents";
import { prepareHumanPlacedTiming } from "../performance-schedule/prepareHumanPlacedTiming";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanPlacementDependency } from "../performance-state/IHumanPlacementDependency";
import type { IHumanPlacementSession } from "../performance-state/IHumanPlacementSession";
import type { IHumanRecordedPlacement } from "../performance-state/IHumanRecordedPlacement";
import { BLEND } from "./BLEND";
import type { ICarrier } from "./ICarrier";
import type { IPreparedPlacement } from "./IPreparedPlacement";
import type { IEntered as IHumanSegmentCutEntered } from "./human-segment-cut/IEntered";
import { entry as humanSegmentCutEntry } from "./human-segment-cut/entry";
import { provisional as humanSegmentCutProvisional } from "./human-segment-cut/provisional";
import { row as humanSegmentCutRow } from "./human-segment-cut/row";
import { indexPlacedHumanAction, readHumanPerformanceWhere } from "./index";
import type { IPaced as IPreparePaceHumanMotionPaced } from "./prepare-pace-human-motion/IPaced";
import type { IResults as IPreparePaceHumanMotionResults } from "./prepare-pace-human-motion/IResults";
import { prepareAgain } from "./prepareAgain";
import { prepareCarrier } from "./prepareCarrier";
import { prepareFindEnteredHumanSegment } from "./prepareFindEnteredHumanSegment";
import { prepareHumanTransition } from "./prepareHumanTransition";
import { prepareLocate } from "./prepareLocate";
import { preparePaceHumanMotion } from "./preparePaceHumanMotion";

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
  admitCut?: (timing: IAutoMovieIntentTiming) => number,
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
    const initialRecorded: number = meetings.records.length;
    const initialTimings: number = self.timings.length;
    try {
      return place(start);
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      meetings.truncate(initialRecorded);
      self.timings.length = initialTimings;
      if (trial) throw error;
      recordFailure(start, error.locate(readHumanPerformanceWhere(self, intent)));
      return { duration: 0, refused: true };
    }
  };

  function recordFailure(
    start: number,
    refusal: IAutoMovieMotionHumanRefusal,
  ): void {
    const previous: IAutoMovieMotionHumanSegment | undefined =
      prepareFindEnteredHumanSegment(person.segments)(start);
    const resolved: IAutoMovieMotionHumanEntryState =
      prepareReadHumanEntry(person, previous)(start, 0);
    recordHumanRefusal(self, refusal, start, resolved.posture.root);
  }

  function place(start: number): IAutoMovieIntentTiming {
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
    type Notice = Parameters<NonNullable<IAutoMovieMotionHumanActionContext["notice"]>>;
    let notices: Map<string | number, Notice> | undefined;
    function prepared(
      blend: number | undefined,
      results?: IPreparePaceHumanMotionResults,
    ): IPreparedPlacement {
      notices = undefined;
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
      const authoring: IAutoMovieMotionHumanActionContext & IHumanPlacementBasisContext =
        trial
          ? context
          : {
              ...context,
              ...(over || (entered.from !== undefined && entered.from.share < 1)
                ? {}
                : { [HUMAN_PLACEMENT_BASIS]: prepareHumanPlacementBasis(person) }),
              notice: (...notice: Notice): void => {
                const placed = (notices ??= new Map<string | number, Notice>());
                placed.set(notice[2] === "error" ? placed.size : notice[0].axis, notice);
              },
            };
      return { ...pace(authoring, results), rebase, settle };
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
    const session: IHumanPlacementSession | undefined = self.placement;
    const saved: IHumanRecordedPlacement | undefined =
      !trial && !over ? session?.reuse?.get(intent) : undefined;
    if (
      saved !== undefined &&
      Object.is(saved.start, start) &&
      saved.previousEntry === previous?.entry &&
      saved.previousEnd === previous?.end &&
      saved.asked === asked &&
      (previous === undefined ||
        session?.reusedEntries?.has(previous.entry) === true)
    ) {
      const reusedCut: IAutoMovieMotionHumanInterruptRow | undefined =
        humanSegmentCutRow(entering(saved.motion));
      if (
        reusedCut?.kind === saved.cut?.kind &&
        reusedCut?.blend === saved.cut?.blend
      ) {
        const length: number = admitCut?.(saved.timing) ?? saved.timing.duration;
        const truncated: boolean =
          previous !== undefined && start < previous.end - 1e-9;
        const located: ReturnType<typeof locate> = locate();
        const origin: number = start - saved.entrySecond;
        const fresh: IPrepareHumanContextResult = prepareHumanContext(self, {
          intent,
          person,
          playing,
          params,
          entry: entry(start, saved.blend),
          start,
          entries,
          previous,
          over: false,
          meetings,
        });
        const rawContext: IAutoMovieMotionHumanActionContext =
          saved.tempo === undefined
            ? fresh.context
            : { ...fresh.context, tempo: saved.tempo };
        const placedContext: IAutoMovieMotionHumanActionContext = fresh.rebase(
          rawContext,
          origin,
        );
        const bare: Omit<IAutoMovieMotionHumanSegment, "composed"> = {
          index: person.segments.length,
          entry: entries.length,
          id: intent.anchor ?? name,
          name,
          params,
          context: placedContext,
          motion: located(saved.motion),
          offset: origin,
          entryTime: start,
          end: start + length,
          stops: [],
          prepare: prepareAgain(
            fresh.settle,
            playing,
            placedContext,
            saved.motion,
            located,
            saved.results,
          ),
        };
        const custody: ReturnType<typeof humanPerformanceContactsHold> =
          humanPerformanceContactsHold(person, bare, false, truncated ? previous?.entry : undefined);
        placeHumanDrivenProps(self, bare);
        if (truncated && previous !== undefined) {
          previous.end = start;
          self.clipped[previous.entry] = start;
          custody.cut?.();
        }
        const segment: IAutoMovieMotionHumanSegment = Object.assign(bare, {
          composed: composeHumanSegment(person, bare),
        });
        if (previous !== undefined)
          segment.transition = prepareHumanTransition(
            person,
            previous,
            segment,
            reusedCut,
          );
        custody.place(segment);
        person.segments.push(segment);
        const anchor:
          | IAutoMovieMotionHumanPerformanceState.IPlacedSubject
          | undefined =
          intent.anchor === undefined
            ? undefined
            : Object.assign(segment, { subject: intent.subject });
        if (anchor !== undefined) self.anchors.push(anchor);
        indexPlacedHumanAction(self, person, segment, false, anchor);
        composeHumanPerson(
          person,
          !truncated && previous === person.segments.at(-2),
          prefixes,
        );
        session?.reusedEntries?.add(bare.entry);
        return saved.timing;
      }
    }

    const tracking: IHumanPlacementDependency | undefined =
      !trial && !over && session?.recorded !== undefined
        ? {
            readEntities: new Set<string>(),
            readPerformers: new Set<string>(),
            readForces: false,
            readOpaque: false,
          }
        : undefined;
    if (!trial && over && session?.recorded !== undefined)
      session.unrecordedSubjects?.add(intent.subject);
    const priorActive: IHumanPlacementDependency | undefined = session?.active;
    if (session !== undefined && tracking !== undefined)
      session.active = tracking;
    let first: IPreparedPlacement;
    let cut: IAutoMovieMotionHumanInterruptRow | undefined = undefined;
    let blend: number | undefined = undefined;
    let firstEntry: number = 0;
    let paced: IPreparePaceHumanMotionPaced;
    try {
      const guess: IPreparedPlacement = prepared(asked);
      if (over && guess.motion.overlay !== true)
        throw new AutoMovieMotionHumanRefusal({
          kind: "channel",
          axis: "over",
          value: name,
          reason: `${name} moves the whole body, so it cannot be performed over another action`,
          fix: `perform ${name} as an action of its own`,
        });
      if (over) {
        cut = undefined;
      } else if (trial) {
        cut = humanSegmentCutProvisional(entering(guess.motion));
      } else cut = humanSegmentCutRow(entering(guess.motion));
      blend = over ? undefined : (cut?.blend ?? BLEND);
      function again(): IPreparedPlacement {
        meetings.truncate(recorded);
        self.timings.length = timings;
        return prepared(blend, guess.results);
      }
      first = blend === asked ? guess : again();
      firstEntry = cut === undefined ? 0 : humanSegmentCutEntry(first.motion, cut);
      // A cut that enters within the action puts its time zero before the cut, and
      // the action is prepared again there.
      if (firstEntry > 0) notices = undefined;
      paced =
        firstEntry > 0
          ? pace(first.rebase(first.context, start - firstEntry), first.results)
          : first;
    } finally {
      if (session !== undefined && tracking !== undefined)
        session.active = priorActive;
    }
    const { context, motion, results }: IPreparePaceHumanMotionPaced = paced;
    admitHumanEvents(name, motion);
    const entrySecond: number =
      motion === first.motion || cut === undefined
        ? firstEntry
        : humanSegmentCutEntry(motion, cut);
    const timing: IAutoMovieIntentTiming =
      prepareHumanPlacedTiming(motion)(entrySecond);
    if (trial) return timing;
    const end: number = start + (admitCut?.(timing) ?? timing.duration);
    const carrier: IAutoMovieMotionHumanSegment | undefined = over ? previous : undefined;
    const channels: readonly AutoMovieMotionHumanChannelClaim[] | undefined =
      carrier === undefined ? undefined : humanOverlayChannels(motion);
    const id: string = intent.anchor ?? name;
    const origin: number = start - entrySecond;
    if (carrier !== undefined) {
      requireYielded(carrier, name, channels!, {
        start,
        end: Math.min(end, person.segments[carrier.index + 1]?.entryTime ?? Infinity),
      });
      if (intent.until?.type !== "proximity")
        requireUnclaimed(person, {
          index: person.overlays.length, name, id, entryTime: start, end,
          channels: channels!,
        });
    } else if (motion.yields !== undefined) {
      const entering = { name, id, motion, offset: origin };
      for (const overlay of person.overlays)
        if (overlay.end > start + 1e-9 && overlay.entryTime < end - 1e-9)
          requireYielded(entering, overlay.name, overlay.channels, {
            start: Math.max(start, overlay.entryTime),
            end: Math.min(end, overlay.end),
          });
    }
    const noticePlace: IAutoMovieMotionHumanRefusal.IWhere | undefined =
      notices === undefined ? undefined : readHumanPerformanceWhere(self, intent);
    // An action aligned into its performer's previous one ends that one where
    // it starts, as the cut the motions just allowed.
    const truncated: boolean =
      !over && previous !== undefined && start < previous.end - 1e-9;
    const located: ReturnType<typeof locate> = locate();
    const placedContext: IAutoMovieMotionHumanActionContext = first.rebase(
      context,
      origin,
    );
    const bare: Omit<IAutoMovieMotionHumanSegment, "composed"> = {
      index: over ? person.overlays.length : person.segments.length,
      entry: entries.length,
      id,
      name,
      params,
      context: placedContext,
      motion: located(motion),
      offset: origin,
      entryTime: start,
      end,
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
    const custody: ReturnType<typeof humanPerformanceContactsHold> =
      humanPerformanceContactsHold(person, bare, over, truncated ? previous?.entry : undefined);
    placeHumanDrivenProps(self, bare);
    if (tracking !== undefined && session?.recorded !== undefined) {
      if (session.recorded.has(intent) || notices !== undefined)
        session.unrecordedSubjects?.add(intent.subject);
      else
        session.recorded.set(intent, {
          intent,
          subject: intent.subject,
          start,
          asked,
          blend,
          cut,
          entrySecond,
          previousEntry: previous?.entry,
          previousEnd: previous?.end,
          motion,
          timing,
          tempo: context.tempo,
          results,
          dependency: tracking,
        });
    }
    if (truncated && previous !== undefined) {
      previous.end = start;
      self.clipped[previous.entry] = start;
      custody.cut?.();
    }
    const segment: IAutoMovieMotionHumanSegment = Object.assign(bare, {
      composed: composeHumanSegment(person, bare),
    });
    if (carrier !== undefined)
      humanPerformanceOverlaysPlace(self, person, segment, channels!);
    else {
      if (previous !== undefined)
        segment.transition = prepareHumanTransition(
          person,
          previous,
          segment,
          cut,
        );
      person.segments.push(segment);
    }
    custody.place(segment);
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
    for (const [finding, witness, severity = "warning"] of notices?.values() ?? []) {
      if (severity === "warning" && witness !== undefined &&
          (witness.filmTime < start || witness.filmTime > end)) continue;
      recordHumanRefusal(
        self,
        new AutoMovieMotionHumanRefusal({
          ...noticePlace,
          ...finding,
        }),
        severity === "error" ? Math.max(start, witness?.filmTime ?? start) : witness?.filmTime ?? start,
        witness?.point ?? context.entry.posture.root,
        severity,
      );
    }
    composeHumanPerson(
      person,
      !over && !truncated && previous === person.segments.at(-2),
      prefixes,
    );
    return timing;
  }
}
