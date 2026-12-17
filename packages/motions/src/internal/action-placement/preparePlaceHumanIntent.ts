import type {
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieError,
  IAutoMovieIntent,
  IAutoMovieIntentTiming,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResult,
  IAutoMovieScheduleContext,
  IAutoMovieScheduleEntry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanOverlayChannels } from "../action-channels/humanOverlayChannels";
import { same } from "../arm-trajectory/clearance/human-arm-seed/same";
import type { IAlignedArmTrial } from "../arm-trajectory/solver/IAlignedArmTrial";
import type { IHumanPlacedPrefix } from "../frame-composition/IHumanPlacedPrefix";
import { composeHumanPerson } from "../frame-composition/composeHumanPerson";
import {
  HUMAN_PLACEMENT_BASIS,
  prepareHumanPlacementBasis,
  type IHumanPlacementBasisContext,
} from "../frame-composition/humanPlacementBasis";
import { hold as humanPerformanceContactsHold } from "../human-contact-windows/human-performance-contacts/hold";
import type { IResult as IPrepareHumanContextResult } from "../human-performance-aim/prepare-human-context/IResult";
import { prepareHumanContext } from "../human-performance-aim/prepareHumanContext";
import type { HumanMeetingIndex } from "../human-performance-reading/human-performance-meeting/HumanMeetingIndex";
import { place as humanPerformanceOverlaysPlace } from "../human-performance-reading/human-performance-overlays/place";
import { requireUnclaimed } from "../human-performance-reading/human-performance-overlays/requireUnclaimed";
import { requireYielded } from "../human-performance-reading/human-performance-overlays/requireYielded";
import { params as humanPerformanceStyleParams } from "../human-performance-reading/human-performance-style/params";
import { prepareHeld } from "../human-performance-reading/prepare-read-human-entry/prepareHeld";
import { prepareReadHumanEntry } from "../human-performance-reading/prepareReadHumanEntry";
import { readHumanPerformancePerson } from "../human-performance-reading/readHumanPerformancePerson";
import { HUMAN_HOLD_FAILURES } from "../human-refusal-diagnostics/HUMAN_HOLD_FAILURES";
import type { HumanMotionAbort } from "../human-refusal-diagnostics/HumanMotionAbort";
import type { IHumanMotionAbortPlace } from "../human-refusal-diagnostics/IHumanMotionAbortPlace";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/isHumanMotionAbort";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { recordHumanMotionFinding } from "../human-refusal-diagnostics/recordHumanMotionFinding";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { readHumanPlaying } from "../instrument-performance/readHumanPlaying";
import type { IMotionSettlementBinding } from "../motion-compiler/trace/IMotionSettlementBinding";
import type { MotionSettlementCause } from "../motion-compiler/trace/MotionSettlementCause";
import { placeHumanDrivenProps } from "../object-articulation/placeHumanDrivenProps";
import { PLANNED_EVENTS_ON_REFUSAL } from "../part-composition/PLANNED_EVENTS_ON_REFUSAL";
import { prepareComposeHumanSegment } from "../part-composition/prepareComposeHumanSegment";
import { DISPLAY_ON_REFUSAL } from "../performance-cues/DISPLAY_ON_REFUSAL";
import { admitHumanEvents } from "../performance-cues/admitHumanEvents";
import type { IAlignedArmSlot } from "../performance-schedule/IAlignedArmSlot";
import { prepareHumanPlacedTiming } from "../performance-schedule/prepareHumanPlacedTiming";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanPlacementDependency } from "../performance-state/IHumanPlacementDependency";
import type { IHumanPlacementSession } from "../performance-state/IHumanPlacementSession";
import type { IHumanRecordedPlacement } from "../performance-state/IHumanRecordedPlacement";
import { isFixedWorldFrameTarget } from "../reference-frames/isFixedWorldFrameTarget";
import { BLEND } from "./BLEND";
import type { HumanPlacementClock } from "./HumanPlacementClock";
import type { ICarrier } from "./ICarrier";
import type { IPreparedPlacement } from "./IPreparedPlacement";
import type { IEntered as IHumanSegmentCutEntered } from "./human-segment-cut/IEntered";
import { entry as humanSegmentCutEntry } from "./human-segment-cut/entry";
import { provisional as humanSegmentCutProvisional } from "./human-segment-cut/provisional";
import { row as humanSegmentCutRow } from "./human-segment-cut/row";
import { indexPlacedHumanAction, readHumanPerformanceWhere } from "./index";
import { isPropStaticForSettle } from "./isPropStaticForSettle";
import type { IPaced as IPreparePaceHumanMotionPaced } from "./prepare-pace-human-motion/IPaced";
import type { IResults as IPreparePaceHumanMotionResults } from "./prepare-pace-human-motion/IResults";
import { prepareAgain } from "./prepareAgain";
import { prepareCarrier } from "./prepareCarrier";
import { prepareFindEnteredHumanSegment } from "./prepareFindEnteredHumanSegment";
import { prepareHumanPropAdmissions } from "./prepareHumanPropAdmissions";
import { prepareHumanTransition } from "./prepareHumanTransition";
import { prepareLocate } from "./prepareLocate";
import { preparePaceHumanMotion } from "./preparePaceHumanMotion";
import { preparePropSettleBaseline } from "./preparePropSettleBaseline";
import { prepareStandLanding } from "./prepareStandLanding";
import { previewHumanMotion } from "./previewHumanMotion";
import { readAuthoredHumanMotion } from "./readAuthoredHumanMotion";
import { sameHumanEntryRates } from "./sameHumanEntryRates";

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
  admitCut?: IAutoMovieScheduleContext["checkCut"],
  reserveEntry?: IAutoMovieScheduleContext["reserveEntry"],
  settlementTrace?: IMotionSettlementBinding,
  armSlot?: IAlignedArmSlot,
): (start: number, clock?: HumanPlacementClock) => IAutoMovieResult<
  IAutoMovieIntentTiming,
  IAutoMovieMotionError | IAutoMovieError.Mapper["schedule"],
  IAutoMovieIntentTiming | null
> {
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
  let settledRead: boolean = false;
  const pace: ReturnType<
    typeof preparePaceHumanMotion<IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanPrepared | null>
  > = preparePaceHumanMotion(
    (context) =>
      readAuthoredHumanMotion(context, playing.template, () => {
        settledRead = true;
      }),
    true,
  );
  const locate: ReturnType<typeof prepareLocate> = prepareLocate(self, intent);
  const carrierAt: ReturnType<typeof prepareCarrier> = prepareCarrier(
    self,
    person,
    intent,
    entries,
    over,
  );
  return (start: number, clock?: HumanPlacementClock) => {
    const initialRecorded: number = meetings.records.length;
    const initialTimings: number = self.timings.length;
    try {
      return place(start, clock);
    } catch (error) {
      if (!isHumanMotionAbort(error) || error.structural) throw error;
      meetings.truncate(initialRecorded);
      self.timings.length = initialTimings;
      return {
        success: false,
        value: null,
        errors: readFailure(
          start,
          error.locate(readHumanPerformanceWhere(self, intent)),
        ),
      };
    }
  };

  function readFailure(
    start: number,
    refusal: HumanMotionAbort,
  ): readonly IAutoMovieMotionError[] {
    const previous: IAutoMovieMotionHumanSegment | undefined =
      prepareFindEnteredHumanSegment(person.segments)(start);
    const resolved: IAutoMovieMotionHumanEntryState =
      prepareReadHumanEntry(person, previous)(start, 0);
    const root = resolved.posture.root;
    return refusal.findings === undefined
      ? [toHumanMotionError(refusal, start, root)]
      : refusal.findings.map((item) =>
          toHumanMotionError(
            item.refusal,
            item.time ?? start,
            item.point ?? root,
          ),
        );
  }

  function place(start: number, clock?: HumanPlacementClock): IAutoMovieResult<
    IAutoMovieIntentTiming,
    IAutoMovieMotionError | IAutoMovieError.Mapper["schedule"],
    IAutoMovieIntentTiming | null
  > {
    const recorded: number = meetings.records.length;
    const timings: number = self.timings.length;
    const prefix = entries.length;
    const pending = armSlot?.pending;
    if (armSlot !== undefined && clock === undefined) delete armSlot.pending;
    const armTrial: IAlignedArmTrial | undefined =
      armSlot === undefined || over || clock !== undefined ? undefined :
        trial ? { mode: "record" } :
          pending?.intent === intent && pending.start === start && pending.prefix === prefix
            ? pending.trial : undefined;
    let notices: Set<IAutoMovieMotionError> | undefined;
    // The current preparation may supply a display even when it failed.
    // A later placement refusal must retain those earlier findings too.
    let refusals: readonly IAutoMovieMotionError[] = [];
    function entryPoint(): IAutoMovieVector3 {
      const prior = prepareFindEnteredHumanSegment(person.segments)(start);
      return prepareReadHumanEntry(person, prior)(start, 0).posture.root;
    }
    const carried: ReturnType<typeof carrierAt> = carrierAt(start);
    if (!carried.success) return incomplete(entryPoint(), carried.errors);
    const { before, previous, admit, entry }: ICarrier = carried.value;
    const admitted = admit(start);
    if (!admitted.success) return incomplete(entryPoint(), admitted.errors);
    function contextAt(
      entered: IAutoMovieMotionHumanEntryState,
    ): IPrepareHumanContextResult {
      return prepareHumanContext(self, {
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
      });
    }
    function prepared(
      blend: number | undefined,
      results?: IPreparePaceHumanMotionResults,
      precomputedEntry?: IAutoMovieMotionHumanEntryState,
    ): IPreparedPlacement<ReturnType<typeof readAuthoredHumanMotion>> {
      notices = undefined;
      settledRead = false;
      let basisUsed: boolean = false;
      const entered: IAutoMovieMotionHumanEntryState =
        precomputedEntry ?? entry(start, blend);
      const {
        context,
        rebase,
        settle,
        settlementDependency,
        readProps,
        recheckReads,
      }: IPrepareHumanContextResult = contextAt(entered);
      const rawBasis: ReturnType<typeof prepareHumanPlacementBasis> | undefined =
        trial || over || (entered.from !== undefined && entered.from.share < 1)
          ? undefined
          : prepareHumanPlacementBasis(self, person);
      const authoring: IAutoMovieMotionHumanActionContext & IHumanPlacementBasisContext =
        trial
          ? context
          : {
              ...context,
              ...(rawBasis === undefined
                ? {}
                : {
                    [HUMAN_PLACEMENT_BASIS]: <T>(
                      basisContext: IAutoMovieMotionHumanActionContext,
                      duration: number,
                      fit: (borrowed: () => boolean) => T,
                    ): T =>
                      rawBasis(basisContext, duration, (
                        borrowed: () => boolean,
                      ): T => {
                        try {
                          return fit(borrowed);
                        } finally {
                          if (borrowed()) basisUsed = true;
                        }
                      }),
                  }),
              notice: (finding): void => {
                (notices ??= new Set()).add(finding);
              },
            };
      let attempt: ReturnType<typeof pace>;
      try {
        attempt = pace(authoring, results, armTrial);
      } finally {
        if (armTrial?.mode === "check") delete armTrial.checks;
      }
      refusals = attempt.motion.success ? [] : attempt.motion.errors;
      return {
        ...attempt,
        rebase,
        settle,
        settlementDependency,
        readProps,
        recheckReads,
        basisRead: (): boolean => basisUsed,
      };
    }
    function incomplete(
      point: IAutoMovieVector3,
      errors: readonly (IAutoMovieMotionError | IAutoMovieError.Mapper["schedule"])[] = [],
      authoredWarnings: readonly IAutoMovieMotionError[] = [],
    ): IAutoMovieResult<never, IAutoMovieMotionError | IAutoMovieError.Mapper["schedule"], null> {
      meetings.truncate(recorded);
      self.timings.length = timings;
      const where = readHumanPerformanceWhere(self, intent);
      const findings: (IAutoMovieMotionError | IAutoMovieError.Mapper["schedule"])[] = [];
      const warnings: IAutoMovieMotionError[] = [];
      const rejected: Set<IAutoMovieMotionError | IAutoMovieError.Mapper["schedule"]> =
        new Set([...refusals, ...errors]);
      for (const finding of new Set([...authoredWarnings, ...(notices ?? [])]))
        if (finding.severity === "error") rejected.add(finding);
        else warnings.push(locatedNotice(finding, where, point));
      for (const error of rejected)
        findings.push(error.domain === "motion" ? locatedNotice(error, where, point) : error);
      return {
        success: false,
        value: null,
        errors: findings,
        ...(warnings.length === 0 ? {} : { warnings }),
      };
    }

    function locatedNotice(
      finding: IAutoMovieMotionError,
      where: IHumanMotionAbortPlace,
      point: IAutoMovieVector3,
    ): IAutoMovieMotionError {
      const filmTime: number = finding.location?.filmTime ?? start;
      const performer: string = finding.performer || where.performer;
      const act: string = finding.act || where.act;
      const instance: number = finding.instance || where.instance;
      const located: IAutoMovieMotionError = {
        ...finding,
        performer,
        act,
        instance,
        location: {
          ...finding.location,
          subject: finding.location?.subject ?? performer,
          act: finding.location?.act ?? act,
          instance: finding.location?.instance ?? instance,
          filmTime,
          point: finding.location?.point ?? point,
        },
      };
      const hold = HUMAN_HOLD_FAILURES.get(finding);
      if (hold !== undefined) HUMAN_HOLD_FAILURES.set(located, hold);
      return located;
    }

    function reportNotice(
      finding: IAutoMovieMotionError,
      where: IHumanMotionAbortPlace,
      end: number,
      point: IAutoMovieVector3,
    ): void {
      const located = locatedNotice(finding, where, point);
      const at = located.location;
      if (located.severity === "warning" && at?.filmTime !== undefined &&
          (at.filmTime < start || at.filmTime > end)) return;
      recordHumanMotionFinding(self, located);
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
    const initial: ReturnType<typeof humanSegmentCutProvisional> | undefined = over
      ? undefined
      : humanSegmentCutProvisional(entering({}));
    if (initial?.success === false)
      return incomplete(entryPoint(), initial.errors, initial.warnings);
    const asked: number | undefined = over
      ? undefined
      : (initial?.value?.blend ?? BLEND);
    if (trial && clock !== undefined) {
      const entered = entry(start, asked);
      const timing = clock(contextAt(entered).context);
      return timing === undefined
        ? incomplete(entered.posture.root)
        : { success: true, value: timing };
    }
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
      const checkedReuse: ReturnType<typeof humanSegmentCutRow> = humanSegmentCutRow(
        entering(saved.motion),
      );
      if (!checkedReuse.success)
        return incomplete(entryPoint(), checkedReuse.errors, checkedReuse.warnings);
      const reusedCut: IAutoMovieMotionHumanInterruptRow | undefined = checkedReuse.value ??
        undefined;
      if (
        reusedCut?.kind === saved.cut?.kind &&
        reusedCut?.blend === saved.cut?.blend
      ) {
        const occurrence = readHumanPerformanceWhere(self, intent);
        const accepted = admitCut?.(saved.timing);
        if (accepted?.success === false)
          return incomplete(entryPoint(), accepted.errors);
        const length: number = accepted?.value ?? saved.timing.duration;
        const truncated: boolean =
          previous !== undefined && start < previous.end - 1e-9;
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
        const located: ReturnType<typeof locate> = prepareStandLanding(
          locate(),
          name,
          placedContext.entry,
          reusedCut,
          saved.entrySecond,
        );
        const placedMotion: IAutoMovieMotionHumanPrepared = located(
          saved.motion,
        );
        const placedRef: { segment?: IAutoMovieMotionHumanSegment } = {};
        let canSkipSettle: (() => boolean) | undefined;
        const independent: boolean = saved.baseIndependent;
        const eligible: boolean = independent &&
          Object.is(origin, placedContext.offset);
        if (eligible) {
          const propBaseline = preparePropSettleBaseline(
            self,
            saved.propReads,
            person,
            start,
            origin,
            placedMotion,
          );
          if (propBaseline !== undefined)
            canSkipSettle = (): boolean =>
              isPropStaticForSettle(
                self,
                saved.propReads,
                propBaseline,
                placedRef.segment,
              );
        }
        const bare: Omit<IAutoMovieMotionHumanSegment, "composed"> = {
          index: person.segments.length,
          entry: reserveEntry?.() ?? entries.length,
          id: intent.anchor ?? name,
          name,
          params,
          context: placedContext,
          motion: placedMotion,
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
            false,
            (finding) =>
              locatedNotice(
                finding,
                occurrence,
                placedContext.entry.posture.root,
              ),
            start,
            start + length,
            canSkipSettle,
            placedMotion,
            saved.warnings,
            settlementTrace,
            !independent
              ? "savedPlacement"
              : !eligible
                ? "offset"
                : canSkipSettle === undefined
                  ? "propBaseline"
                  : "propRecheck",
          ),
        };
        const custody: ReturnType<typeof humanPerformanceContactsHold> =
          humanPerformanceContactsHold(
            person,
            bare,
            false,
            truncated ? previous?.entry : undefined,
          );
        if (!custody.success)
          return incomplete(placedContext.entry.posture.root, custody.errors, custody.warnings);
        const driven: ReturnType<typeof placeHumanDrivenProps> = placeHumanDrivenProps(
          self,
          bare,
        );
        if (!driven.success)
          return incomplete(placedContext.entry.posture.root, driven.errors, driven.warnings);
        for (const warning of driven.warnings ?? [])
          reportNotice(warning, occurrence, bare.end, placedContext.entry.posture.root);
        if (truncated && previous !== undefined) {
          previous.end = start;
          self.clipped[previous.entry] = start;
          custody.value.cut?.();
        }
        const stagedReuse = prepareComposeHumanSegment(person, bare)(
          bare.motion.tracks,
        );
        const segment: IAutoMovieMotionHumanSegment = Object.assign(bare, {
          composed: stagedReuse(undefined, undefined),
        });
        placedRef.segment = segment;
        if (previous !== undefined) {
          segment.transition = prepareHumanTransition(
            person,
            previous,
            segment,
            reusedCut,
          );
          segment.composed = stagedReuse(segment.transition, undefined);
        }
        custody.value.place(segment);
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
          !truncated && person.holds.length === 0 && person.overlays.length === 0,
        );
        session?.reusedEntries?.add(bare.entry);
        return { success: true, value: saved.timing };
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
    let first: IPreparedPlacement<ReturnType<typeof readAuthoredHumanMotion>>;
    let cut: IAutoMovieMotionHumanInterruptRow | undefined = undefined;
    let blend: number | undefined = undefined;
    let firstEntry: number = 0;
    let paced: IPreparePaceHumanMotionPaced<ReturnType<typeof readAuthoredHumanMotion>>;
    try {
      const guess = prepared(asked);
      const proposed = guess.motion.value;
      if (proposed === null) {
        const failed: ReturnType<typeof noHumanMotionValue> = noHumanMotionValue(
          guess.motion,
        );
        return incomplete(
          guess.context.entry.posture.root,
          failed.errors,
          failed.warnings,
        );
      }
      if (over && proposed.overlay !== true)
        return incomplete(guess.context.entry.posture.root, [toHumanMotionError({
          kind: "channel",
          axis: "over",
          value: name,
          reason: `${name} moves the whole body, so it cannot be performed over another action`,
          fix: `perform ${name} as an action of its own`,
        }, start)]);
      if (over) {
        cut = undefined;
      } else {
        const selected: ReturnType<typeof humanSegmentCutRow> = trial
          ? humanSegmentCutProvisional(entering(proposed))
          : humanSegmentCutRow(entering(proposed));
        if (!selected.success)
          return incomplete(guess.context.entry.posture.root, selected.errors, selected.warnings);
        cut = selected.value ?? undefined;
      }
      blend = over ? undefined : (cut?.blend ?? BLEND);
      function again(
        precomputedEntry: IAutoMovieMotionHumanEntryState,
      ): IPreparedPlacement<ReturnType<typeof readAuthoredHumanMotion>> {
        meetings.truncate(recorded);
        self.timings.length = timings;
        return prepared(blend, guess.results, precomputedEntry);
      }
      if (blend === asked) {
        first = guess;
      } else {
        const nextEntry: IAutoMovieMotionHumanEntryState = entry(start, blend);
        first = sameHumanEntryRates(guess.context.entry, nextEntry)
          ? guess
          : again(nextEntry);
      }
      const preparedFirst = first.motion.value;
      if (!first.motion.success && preparedFirst === null)
        return incomplete(first.context.entry.posture.root, first.motion.errors);
      if (first.motion.success && cut !== undefined) {
        const entered = humanSegmentCutEntry(first.motion.value, cut);
        if (!entered.success)
          return incomplete(first.context.entry.posture.root, entered.errors);
        firstEntry = entered.value;
      }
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
    const { context, motion: authored, results } = paced;
    const proposed: typeof authored.value = authored.value;
    if (proposed === null) {
      const failed: ReturnType<typeof noHumanMotionValue> = noHumanMotionValue(
        authored,
      );
      return incomplete(
        context.entry.posture.root,
        failed.errors,
        failed.warnings,
      );
    }
    const admittedEvents: ReturnType<typeof admitHumanEvents> = admitHumanEvents(
      name,
      proposed,
    );
    const where: IHumanMotionAbortPlace = readHumanPerformanceWhere(
      self,
      intent,
    );
    refusals = [
      ...(authored.success ? [] : authored.errors),
      ...(admittedEvents.success ? [] : admittedEvents.errors),
    ];
    const admittedMotion: typeof admittedEvents.value = admittedEvents.value;
    if (admittedMotion === null || (trial && refusals.length > 0)) {
      if (
        trial &&
        admittedMotion !== null &&
        PLANNED_EVENTS_ON_REFUSAL in admittedMotion
      ) {
        const plannedEvents = (
          admittedMotion as IAutoMovieMotionHumanPrepared & {
            readonly [PLANNED_EVENTS_ON_REFUSAL]: IAutoMovieMotionHumanPrepared["events"];
          }
        )[PLANNED_EVENTS_ON_REFUSAL];
        if (plannedEvents.length > 0) {
          const hint: IAutoMovieIntentTiming = prepareHumanPlacedTiming({
            ...admittedMotion,
            events: plannedEvents,
          })(firstEntry);
          const failure = incomplete(
            context.entry.posture.root,
            [],
            authored.warnings,
          );
          return { ...failure, value: hint };
        }
      }
      return incomplete(context.entry.posture.root, [], authored.warnings);
    }
    let entrySecond: number = firstEntry;
    if (
      refusals.length === 0 &&
      proposed !== first.motion.value &&
      cut !== undefined
    ) {
      const entered = humanSegmentCutEntry(proposed, cut);
      if (!entered.success)
        return incomplete(context.entry.posture.root, entered.errors);
      entrySecond = entered.value;
    }
    const attempted: boolean = !authored.success || !admittedEvents.success;
    const motion: IAutoMovieMotionHumanPrepared = attempted
      ? previewHumanMotion(
          admittedMotion,
          !authored.success && admittedEvents.success
            ? admittedMotion.events.filter(
                (event): boolean => DISPLAY_ON_REFUSAL in event && event[DISPLAY_ON_REFUSAL] === true,
              )
            : [],
        )
      : admittedMotion;
    const timing: IAutoMovieIntentTiming = prepareHumanPlacedTiming(
      attempted ? { ...motion, events: [] } : motion,
    )(entrySecond);
    const realized: IAutoMovieResult<IAutoMovieIntentTiming, IAutoMovieMotionError> = !attempted
      ? { success: true, value: timing }
      : {
          success: false,
          value: timing,
          errors: refusals.map(
            (finding: IAutoMovieMotionError): IAutoMovieMotionError =>
              locatedNotice(finding, where, context.entry.posture.root),
          ),
        };
    if (trial) {
      if (armSlot !== undefined && armTrial?.checks !== undefined && realized.success &&
          entries.length === prefix && !settledRead && firstEntry === 0 &&
          meetings.records.length === recorded && self.timings.length === timings) {
        armTrial.mode = "check";
        armSlot.pending = { intent, start, prefix, trial: armTrial };
      }
      return realized;
    }
    const accepted = attempted ? undefined : admitCut?.(timing);
    if (accepted?.success === false)
      return incomplete(context.entry.posture.root, accepted.errors);
    const end: number = start + (accepted?.value ?? timing.duration);
    const carrier: IAutoMovieMotionHumanSegment | undefined = over
      ? previous
      : undefined;
    const channels: readonly AutoMovieMotionHumanChannelClaim[] | undefined =
      carrier === undefined ? undefined : humanOverlayChannels(motion);
    const id: string = intent.anchor ?? name;
    const origin: number = start - entrySecond;
    const conflicts: IAutoMovieMotionError[] = [];
    if (carrier !== undefined) {
      conflicts.push(...requireYielded(carrier, name, channels!, {
        start,
        end: Math.min(end, person.segments[carrier.index + 1]?.entryTime ?? Infinity),
      }));
      if (intent.until?.type !== "proximity")
        conflicts.push(...requireUnclaimed(person, {
          index: person.overlays.length, name, id, entryTime: start, end,
          channels: channels!,
        }));
    } else if (motion.yields !== undefined) {
      const entering = { name, id, motion, offset: origin };
      for (const overlay of person.overlays)
        if (overlay.end > start + 1e-9 && overlay.entryTime < end - 1e-9)
          conflicts.push(...requireYielded(entering, overlay.name, overlay.channels, {
            start: Math.max(start, overlay.entryTime),
            end: Math.min(end, overlay.end),
          }));
    }
    if (conflicts.length !== 0)
      return incomplete(context.entry.posture.root, conflicts);
    const noticePlace: IHumanMotionAbortPlace = where;
    // An action aligned into its performer's previous one ends that one where
    // it starts, as the cut the motions just allowed.
    const truncated: boolean =
      !over && previous !== undefined && start < previous.end - 1e-9;
    const located: ReturnType<typeof locate> = prepareStandLanding(
      locate(),
      name,
      context.entry,
      cut,
      entrySecond,
    );
    const placedContext: IAutoMovieMotionHumanActionContext = first.rebase(
      context,
      origin,
    );
    const placedMotion: IAutoMovieMotionHumanPrepared = located(motion);
    const propReads = first.readProps();
    const recheck: (() => boolean) | undefined = first.recheckReads();
    // The preview strips effects. Inspect the producer before deciding whether
    // to reuse it, and keep reworded pace and event diagnostics on the replay path.
    const originalErrors: readonly IAutoMovieMotionError[] | undefined =
      !authored.success && paced.originalRefusal && admittedEvents.success && recheck !== undefined &&
      firstEntry === 0 && !over && proposed.weapons.length === 0
        ? authored.errors : undefined;
    // Record the first failed guard where it is evaluated. Replaying checks
    // for a trace could observe a different live dependency.
    const blocked: MotionSettlementCause | undefined =
      attempted && originalErrors === undefined
        ? "attempted"
        : settledRead
          ? "settledRead"
          : first.basisRead()
            ? "basis"
            : results.dependent === true
              ? "dependentPlan"
              : !Object.is(origin, context.offset)
                ? "offset"
                : undefined;
    const eligible: boolean = blocked === undefined &&
      motion.weapons.length === 0;
    const dependency: MotionSettlementCause | undefined = eligible
      ? first.settlementDependency()
      : blocked;
    const independent: boolean = eligible && dependency === undefined;
    const admissions: (() => boolean) | undefined =
      independent && !over
        ? prepareHumanPropAdmissions(propReads, motion)
        : undefined;
    // A transform of fixed world frames remains fixed. A reach on the performer's own skeleton
    // follows its sampled bones, without consulting another placed action.
    // An overlay can read its carrier, so retain its stricter input gate.
    const fixedInputs: boolean =
      independent &&
      (motion.inputs.length === 0 || (!over && motion.inputs.every((
        { target },
      ): boolean =>
        isFixedWorldFrameTarget(target) ||
        (target.type === "link" && (target.entity === undefined || target.entity === intent.subject)),
      )));
    const baseIndependent: boolean = fixedInputs &&
      propReads.every((
      read,
    ): boolean => read.admissions === undefined);
    let cause: MotionSettlementCause | undefined = !independent
      ? dependency
      : admissions !== undefined
        ? "admissionRecheck"
        : !fixedInputs
          ? "liveInput"
          : !baseIndependent
            ? "propAdmission"
            : "propBaseline";
    const placedRef: { segment?: IAutoMovieMotionHumanSegment } = {};
    let canSkipSettle: (() => boolean) | undefined = admissions;
    if (baseIndependent) {
      const propBaseline = preparePropSettleBaseline(
        self,
        propReads,
        person,
        start,
        origin,
        placedMotion,
      );
      if (propBaseline !== undefined) {
        if (!over) {
          cause = "propRecheck";
          canSkipSettle = (): boolean =>
            isPropStaticForSettle(self, propReads, propBaseline, placedRef.segment);
        } else if (carrier !== undefined && person.holds.length === 0) {
          cause = "overlayRecheck";
          const carrierMotion: IAutoMovieMotionHumanPrepared = carrier.motion;
          const priorOverlayList: readonly IAutoMovieMotionHumanSegment.IOverlay[] =
            [...person.overlays];
          const priorOverlayMotions: readonly IAutoMovieMotionHumanPrepared[] =
            priorOverlayList.map(
              (overlay): IAutoMovieMotionHumanPrepared => overlay.motion,
            );
          canSkipSettle = (): boolean =>
            person.holds.length === 0 &&
            carrier.motion === carrierMotion &&
            priorOverlayList.every(
              (overlay, i): boolean => overlay.motion === priorOverlayMotions[i],
            ) &&
            isPropStaticForSettle(self, propReads, propBaseline, placedRef.segment);
        } else cause = "overlay";
      }
    }
    // A prop can start on a wearer and reach the hand before this action.
    // Its global baseline is then unavailable, but its entry-frame reads
    // are still journaled. Verify both the actual transform and the grip.
    // No reader of a later frame, state or untracked method qualifies.
    const heldFrames = baseIndependent && !over && recheck !== undefined &&
      canSkipSettle === undefined && propReads.length !== 0 &&
      propReads.every((read) => !read.dynamic && read.maxFrameTime === start &&
        read.maxStateTime === -Infinity &&
        (placedContext.entry.holds.left === read.subject ||
          placedContext.entry.holds.right === read.subject));
    if (heldFrames) {
      cause = "readRecheck";
      canSkipSettle = recheck;
    }
    // An admitted action whose only live inputs were other performers settles
    // again only when a read its placement journaled changed: under the
    // guards above, those reads are all the preparation can see differently,
    // so the placed motion stands while they hold. Only a native refusal
    // with no pacing or admission changes can carry its findings forward.
    if (
      recheck !== undefined &&
      !over &&
      eligible &&
      dependency === "performer" &&
      motion.inputs.every(({ target }): boolean =>
        isFixedWorldFrameTarget(target) ||
        (target.type === "link" && (target.entity === undefined || target.entity === intent.subject)),
      )
    ) {
      cause = "readRecheck";
      canSkipSettle = recheck;
    }
    // A placement can replace the person's hold array after an earlier
    // refusal. Reconstruct both hands at this entry, including grip, roll
    // and intended use. Later acquisitions outside the entry do not matter.
    if (
      (heldFrames ||
      originalErrors !== undefined) &&
      canSkipSettle !== undefined
    ) {
      const verify = canSkipSettle;
      const { holds, holdSites, uses } = placedContext.entry;
      canSkipSettle = (): boolean => {
        const current = prepareHeld(person.holds)(start);
        return same(current.holds, holds) && same(current.holdSites, holdSites) &&
          same(current.uses, uses) && verify();
      };
    }
    const bare: Omit<IAutoMovieMotionHumanSegment, "composed"> = {
      index: over ? person.overlays.length : person.segments.length,
      entry: reserveEntry?.() ?? entries.length,
      id,
      name,
      params,
      context: placedContext,
      motion: placedMotion,
      ...(attempted ? { attempted: true } : {}),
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
        attempted,
        (finding) =>
          locatedNotice(finding, noticePlace, placedContext.entry.posture.root),
        start,
        end,
        canSkipSettle,
        placedMotion,
        authored.warnings,
        settlementTrace,
        cause,
        originalErrors,
      ),
    };
    const custody: ReturnType<typeof humanPerformanceContactsHold> =
      humanPerformanceContactsHold(
        person,
        bare,
        over,
        truncated ? previous?.entry : undefined,
      );
    if (!custody.success)
      return incomplete(placedContext.entry.posture.root, custody.errors, custody.warnings);
    if (!attempted) {
      const driven: ReturnType<typeof placeHumanDrivenProps> = placeHumanDrivenProps(
        self,
        bare,
      );
      if (!driven.success)
        return incomplete(placedContext.entry.posture.root, driven.errors, driven.warnings);
      for (const warning of driven.warnings ??
        [])
        (notices ??= new Set()).add(warning);
    }
    if (tracking !== undefined && session?.recorded !== undefined) {
      if (attempted || session.recorded.has(intent) || notices !== undefined)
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
          baseIndependent,
          propReads,
          warnings: authored.warnings,
        });
    }
    if (truncated && previous !== undefined) {
      previous.end = start;
      self.clipped[previous.entry] = start;
      custody.value.cut?.();
    }
    const staged = prepareComposeHumanSegment(person, bare)(bare.motion.tracks);
    const segment: IAutoMovieMotionHumanSegment = Object.assign(bare, {
      composed: staged(undefined, undefined),
    });
    placedRef.segment = segment;
    if (carrier !== undefined)
      humanPerformanceOverlaysPlace(self, person, segment, channels!);
    else {
      if (previous !== undefined) {
        segment.transition = prepareHumanTransition(
          person,
          previous,
          segment,
          cut,
        );
        segment.composed = staged(segment.transition, undefined);
      }
      person.segments.push(segment);
    }
    custody.value.place(segment);
    const anchor:
      | IAutoMovieMotionHumanPerformanceState.IPlacedSubject
      | undefined =
      attempted || intent.anchor === undefined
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
    for (const finding of notices?.values() ?? [])
      if (finding.severity === "warning")
        reportNotice(finding, noticePlace, end, context.entry.posture.root);
    composeHumanPerson(
      person,
      !over && !truncated && previous === person.segments.at(-2),
      prefixes,
      !over && !truncated && person.holds.length === 0 && person.overlays.length === 0,
    );
    return realized;
  }
}
