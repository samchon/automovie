import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionWeaponContact,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  indexPlacedHumanAction,
  readHumanPerformanceWhere,
} from "./index";
import {
  readHumanPerformancePerson,
} from "../human-performance-reading/readHumanPerformancePerson";
import { admitHumanEvents } from "../performance-cues/admitHumanEvents";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import { placeHumanDrivenProps } from "../object-articulation/placeHumanDrivenProps";
import { prepareFindEnteredHumanSegment } from "./prepareFindEnteredHumanSegment";
import { prepareHumanContext } from "../human-performance-aim/prepareHumanContext";
import { prepareHumanPlacedTiming } from "../performance-schedule/prepareHumanPlacedTiming";
import { prepareHumanTransition } from "./prepareHumanTransition";
import { preparePaceHumanMotion } from "./preparePaceHumanMotion";
import { prepareReadHumanEntry } from "../human-performance-reading/prepareReadHumanEntry";
import { readHumanPlaying } from "../instrument-performance/readHumanPlaying";
import { composeHumanPerson } from "../frame-composition/composeHumanPerson";
import type { IHumanPlacedPrefix } from "../frame-composition/IHumanPlacedPrefix";
import type { HumanMeetingIndex } from "../human-performance-reading/human-performance-meeting/HumanMeetingIndex";
import { params as humanPerformanceStyleParams } from "../human-performance-reading/human-performance-style/params";
import type { IResults as IPreparePaceHumanMotionResults } from "./prepare-pace-human-motion/IResults";
import type { IResult as IPrepareHumanContextResult } from "../human-performance-aim/prepare-human-context/IResult";
import type { IEntered as IHumanSegmentCutEntered } from "./human-segment-cut/IEntered";
import { provisional as humanSegmentCutProvisional } from "./human-segment-cut/provisional";
import { row as humanSegmentCutRow } from "./human-segment-cut/row";
import { entry as humanSegmentCutEntry } from "./human-segment-cut/entry";
import type { IPaced as IPreparePaceHumanMotionPaced } from "./prepare-pace-human-motion/IPaced";
import { cutHolds as humanPerformanceContactsCutHolds } from "../human-contact-windows/human-performance-contacts/cutHolds";
import { place as humanPerformanceOverlaysPlace } from "../human-performance-reading/human-performance-overlays/place";
import { hold as humanPerformanceContactsHold } from "../human-contact-windows/human-performance-contacts/hold";
import type { IHandover as IPreparePaceHumanMotionHandover } from "./prepare-pace-human-motion/IHandover";
import { handover as preparePaceHumanMotionHandover } from "./prepare-pace-human-motion/handover";
import { release as stationarySeatAdmissionRelease } from "../locomotion/stationary-seat-admission/release";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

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

/**
 * The blend of a cut that states none, seconds.
 */
const BLEND: number = 0.25;

/** A paced placement and its settled context stage. */
interface IPreparedPlacement extends IPreparePaceHumanMotionPaced {
  rebase: IPrepareHumanContextResult["rebase"];
  settle: IPrepareHumanContextResult["settle"];
}

/**
 * The action an intent follows, or rides, with its admission of a start and
 * the state it is left in.
 */
interface ICarrier {
  previous: IAutoMovieMotionHumanSegment | undefined;
  admit: (start: number) => void;
  entry: ReturnType<typeof prepareReadHumanEntry>;
}

/**
 * An intent follows its performer's last placed action whenever it starts,
 * which ends where the schedule ended it; one performed over an action rides
 * the one that carries the body at its start.
 */
function prepareCarrier(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  intent: IAutoMovieIntent,
  before: IAutoMovieScheduleEntry | undefined,
  over: boolean,
): (start: number) => ICarrier {
  const name: AutoMovieMotionHumanActionKey = intent.capability;
  if (over) {
    const admit: ICarrier["admit"] = prepareAdmitStart(name, undefined, 0);
    const entered: ReturnType<
      typeof prepareFindEnteredHumanSegment<IAutoMovieMotionHumanSegment>
    > = prepareFindEnteredHumanSegment(person.segments);
    return (start: number): ICarrier => {
      const previous: IAutoMovieMotionHumanSegment = carrier(
        entered,
        intent,
        start,
      );
      return {
        previous,
        admit,
        entry: prepareReadHumanEntry(person, previous),
      };
    };
  }
  const previous: IAutoMovieMotionHumanSegment | undefined =
    person.segments.at(-1);
  if (previous !== undefined && before !== undefined)
    previous.end = self.clipped[before.index] ?? before.end;
  const followed: ICarrier = {
    previous,
    admit: prepareAdmitStart(name, previous, previous?.entryTime ?? 0),
    entry: prepareReadHumanEntry(person, previous),
  };
  return (): ICarrier => followed;
}

/**
 * A placed motion whose refusal at a read names its act: its posture tracks,
 * and the readers they give once a contact stops them, located where the intent
 * is placed.
 */
function prepareLocate(
  self: IHumanPerformanceState,
  intent: IAutoMovieIntent,
): () => (
  motion: IAutoMovieMotionHumanPrepared,
) => IAutoMovieMotionHumanPrepared {
  return () => {
    const where: IAutoMovieMotionHumanRefusal.IWhere =
      readHumanPerformanceWhere(self, intent);
    function located(read: Read): Read {
      return (...args: Parameters<Read>): IAutoMovieMotionHumanPosture =>
        AutoMovieMotionHumanRefusal.located(
          where,
          (): IAutoMovieMotionHumanPosture => read(...args),
        );
    }
    function locatedReads(
      { read, prepareRead }: IAutoMovieMotionHumanPreparedPosture.IReads,
    ): IAutoMovieMotionHumanPreparedPosture.IReads {
      return {
        read: located(read),
        ...(prepareRead === undefined
          ? {}
          : {
              prepareRead: (...args: Parameters<typeof prepareRead>): Read =>
                AutoMovieMotionHumanRefusal.located(where, () =>
                  located(prepareRead(...args)),
                ),
            }),
      };
    }
    return (motion) => ({
      ...motion,
      tracks: motion.tracks.map(
        (
          track: IAutoMovieMotionHumanPreparedTrack,
        ): IAutoMovieMotionHumanPreparedTrack => {
          if (track.type !== "posture") return track;
          const { stop, preparePlaced }: IAutoMovieMotionHumanPreparedPosture =
            track;
          return {
            ...track,
            ...locatedReads(track),
            ...(preparePlaced === undefined
              ? {}
              : {
                  preparePlaced: (...args: Parameters<typeof preparePlaced>) => {
                    const placement = AutoMovieMotionHumanRefusal.located(
                      where,
                      () => preparePlaced(...args),
                    );
                    return placement?.read === undefined
                      ? placement
                      : { ...placement, read: located(placement.read) };
                  },
                }),
            ...(stop === undefined
              ? {}
              : {
                  stop: (
                    ...args: Parameters<typeof stop>
                  ): IAutoMovieMotionHumanPreparedPosture.IReads =>
                    AutoMovieMotionHumanRefusal.located(where, () =>
                      locatedReads(stop(...args)),
                    ),
                }),
          };
        },
      ),
    });
  };
}

type Read = IAutoMovieMotionHumanPreparedPosture["read"];

/**
 * A placed action's motion prepared again in its own context on the placed
 * film, its timing as it was placed.
 */
function prepareAgain(
  settle: IPrepareHumanContextResult["settle"],
  { template }: IAutoMovieMotionHumanPlaying,
  context: IAutoMovieMotionHumanActionContext,
  { end, events, decisive, launches }: IAutoMovieMotionHumanPrepared,
  located: ReturnType<ReturnType<typeof prepareLocate>>,
  { arms, seats }: IPreparePaceHumanMotionResults,
): NonNullable<IAutoMovieMotionHumanSegment["prepare"]> {
  return (
    stops: readonly IAutoMovieMotionWeaponContact[],
  ): IAutoMovieMotionHumanPrepared => {
    const handover: IPreparePaceHumanMotionHandover =
      preparePaceHumanMotionHandover({ arms, seats });
    const motion: IAutoMovieMotionHumanPrepared = located({
      ...template({
        ...settle(context),
        handover,
        ...(stops.length === 0 ? {} : { stops }),
      }),
      end,
      events,
      // The settled sweep and capture receipts refer to the placed launches.
      launches,
      ...(decisive === undefined ? {} : { decisive }),
    });
    seats = undefined;
    stationarySeatAdmissionRelease(handover);
    return motion;
  };
}
/**
 * The action an intent performed over one rides at its start.
 */
function carrier(
  entered: (t: number) => IAutoMovieMotionHumanSegment | undefined,
  intent: IAutoMovieIntent,
  start: number,
): IAutoMovieMotionHumanSegment {
  const name: AutoMovieMotionHumanActionKey = intent.capability;
  const found: IAutoMovieMotionHumanSegment | undefined = entered(start);
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "over",
      value: name,
      reason: `${name} is performed over an action, and ${intent.subject} performs none at ${start.toFixed(2)} s`,
      fix: "append the action that carries the body first, then put self one over it",
    });
  return found;
}

/**
 * An action starts within the film and no earlier than the one before it.
 */
function prepareAdmitStart(
  name: AutoMovieMotionHumanActionKey,
  previous: IAutoMovieMotionHumanSegment | undefined,
  floor: number,
): (start: number) => void {
  return (start: number): void => {
    if (start >= floor - 1e-9) return;
    throw new AutoMovieMotionHumanRefusal({
      kind: "cut",
      axis: "sync",
      value: start,
      feasible: {
        kind: "range",
        minimum: Math.max(0, floor),
        maximum: null,
        unit: "s",
      },
      reason: `${name} would start at ${start.toFixed(2)} s, before ${
        start < -1e-9 || previous === undefined
          ? "the film begins"
          : `${previous.name} begins at ${previous.entryTime.toFixed(2)} s`
      }`,
      fix: "align it to a later instant, or give it a smaller negative offset",
    });
  };
}
