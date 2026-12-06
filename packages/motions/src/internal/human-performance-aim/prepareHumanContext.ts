import type { AutoMovieHumanoidBone, AutoMovieMotionHumanActionKey, AutoMovieMotionHumanScheduledInstant, IAutoMovieMotionEntityReader, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanComposed, IAutoMovieMotionHumanForce, IAutoMovieMotionHumanObstacle, IAutoMovieMotionHumanPerformanceAim, IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanPlaying, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanSegment, IAutoMovieMotionJointTiming, IAutoMovieMotionMeeting, IAutoMovieMotionTarget, IAutoMovieResolvedBones } from "@automovie/interface";

import { prepareHumanFrameScope } from "../reference-frames/prepareHumanFrameScope";
import { retimeHumanPart } from "../prepared-motion-travel/retimeHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import {
  prepareHumanAimTarget,
} from "./prepareHumanAimTarget";
import {
  prepareHumanAimPerformer,
} from "./prepareHumanAimPerformer";
import {
  readHumanPerformanceInstant,
} from "../performance-layers/readHumanPerformanceInstant";
import { HumanPerformancePlaceAction } from "../human-performance-reading/HumanPerformancePlaceAction";
import { prepareHumanPlaceCue } from "../performance-cues/prepareHumanPlaceCue";
import { HumanPerformancePlacePerformer } from "../human-performance-reading/HumanPerformancePlacePerformer";
import {
  countPlacedHumanActionOccurrences,
} from "../action-placement";
import { HumanPerformancePlaceProp } from "../human-performance-reading/HumanPerformancePlaceProp";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import { prepareHumanAheadDemands } from "../action-placement/prepareHumanAheadDemands";
import { prepareHumanCarrier } from "../reference-frames/prepareHumanCarrier";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { readHumanAheadCut } from "../action-placement/readHumanAheadCut";
import type { IProps as IPrepareHumanContextProps } from "./prepare-human-context/IProps";
import type { IResult as IPrepareHumanContextResult } from "./prepare-human-context/IResult";
import { prepareWithin as humanForcePrepareWithin } from "../force-exchange/human-force/prepareWithin";
import { skill as humanPerformanceStyleSkill } from "../human-performance-reading/human-performance-style/skill";
import { stream as humanSkillStream } from "../striking-timing/human-skill/stream";
import { series as humanSkillSeries } from "../striking-timing/human-skill/series";
import { reader as humanPerformanceMeetingReader } from "../human-performance-reading/human-performance-meeting/reader";
import { reader as humanPerformanceJointReader } from "../authored-motion-timing/human-performance-joint/reader";
import { cast as humanPerformanceMeetingCast } from "../human-performance-reading/human-performance-meeting/cast";
import { plays as humanPerformanceMeetingPlays } from "../human-performance-reading/human-performance-meeting/plays";
import type { HumanMeetingIndex } from "../human-performance-reading/human-performance-meeting/HumanMeetingIndex";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * What one placed intent prepares from: its performer's entry state and the
 * performance's readers, each a closure over data alone.
 */
export function prepareHumanContext(
  self: IHumanPerformanceState,
  props: IPrepareHumanContextProps,
): IPrepareHumanContextResult {
  const { intent, person, playing, params, entry, previous, over } = props;
  const origin: number = props.start;
  const name: AutoMovieMotionHumanActionKey = intent.capability;
  const body: IAutoMovieMotionHumanBody = person.performer.body;
  const instance: number = countPlacedHumanActionOccurrences(
    self,
    person,
    intent.anchor ?? name,
  );
  const meetings: readonly (number | undefined)[] = waiting(
    self,
    intent.subject,
  );
  function prepareOwnBones(
    requested?: readonly AutoMovieHumanoidBone[],
  ): () => IAutoMovieResolvedBones {
    const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      requested,
    );
    return (): IAutoMovieResolvedBones => bones(entry.pose);
  }
  function named(id: string, otherwise: string): string {
    return (
      Object.entries(params).find(
        ([, value]: [string, unknown]): boolean => value === id,
      )?.[0] ?? otherwise
    );
  }
  const aiming: IAutoMovieMotionHumanPerformanceAim.IOwn =
    prepareHumanAimPerformer(body, prepareOwnBones, intent.subject);
  const within: ReturnType<typeof humanForcePrepareWithin> =
    humanForcePrepareWithin(self.forces, intent.subject);
  function prepareForces(
    offset: number,
  ): NonNullable<IAutoMovieMotionHumanActionContext["forces"]> {
    return (start: number, end: number): readonly IAutoMovieMotionHumanForce[] =>
      within(offset + start, offset + end);
  }
  function prop(
    carrier?: IAutoMovieMotionHumanComposed,
  ): IAutoMovieMotionHumanActionContext["prop"] {
    return HumanPerformancePlaceProp(
      self,
      intent.subject,
      carrier === undefined ? undefined : prepareCarrierBones(body, carrier),
      named,
      playing.catching,
    );
  }
  const carrier: IAutoMovieMotionHumanSegment | undefined = over
    ? previous
    : undefined;
  const priorOverlays: IAutoMovieMotionHumanSegment.IOverlay[] =
    carrier === undefined ? [] : [...person.overlays];
  const prior: ReadonlySet<number> | undefined =
    carrier === undefined
      ? undefined
      : new Set(
          [...person.segments, ...priorOverlays].map(({ entry }) => entry),
        );
  const own: IAutoMovieMotionHumanActionContext = {
    subject: intent.subject,
    body,
    params,
    skill: humanPerformanceStyleSkill(person.performer, name, person.skill),
    ...(person.performer.style?.seed === undefined
      ? {}
      : { styleSeed: person.performer.style.seed }),
    ...(person.performer.attributes === undefined
      ? {}
      : { attributes: person.performer.attributes }),
    ...(playing.discipline === undefined
      ? {}
      : { discipline: playing.discipline }),
    entry,
    offset: origin,
    ...(over && previous !== undefined
      ? { beneath: [beneath(previous, origin)] }
      : {}),
    time: (at: AutoMovieMotionHumanScheduledInstant): number =>
      readHumanPerformanceInstant(self, at, props.entries),
    prepareAim: (
      target: IAutoMovieMotionTarget,
    ): ((t: number) => IAutoMovieMotionHumanPerformanceAim.IResult) => {
      const read: ReturnType<typeof prepareHumanAimTarget> =
        prepareHumanAimTarget(self, target, aiming, meetings);
      return (t: number): IAutoMovieMotionHumanPerformanceAim.IResult =>
        read(t, entry.posture);
    },
    forces: prepareForces(origin),
    random: (channel: string): ReturnType<typeof humanSkillStream> =>
      humanSkillStream(
        person.skill,
        intent.subject,
        intent.anchor ?? name,
        instance,
        channel,
      ),
    series: (
      channel: string,
    ): IAutoMovieMotionHumanActionContext.ISeries => ({
      random: humanSkillSeries(
        person.skill,
        intent.subject,
        intent.anchor ?? name,
        channel,
      ),
      index: instance,
    }),
    cue: prepareHumanPlaceCue(self, named),
    obstacles: (): readonly IAutoMovieMotionHumanObstacle[] => self.obstacles,
    performer: HumanPerformancePlacePerformer(
      self,
      intent.subject,
      prepareOwnBones,
      meetings,
      named,
    ),
    prop: prop(carrier?.composed),
    meeting: humanPerformanceMeetingReader(
      self,
      intent.subject,
      body,
      entry,
      origin,
      name,
      props.meetings,
    ),
    timing: humanPerformanceJointReader(self, intent.subject, origin),
    action: HumanPerformancePlaceAction(self, named),
  };
  const cut: IAutoMovieMotionHumanActionContext.ICut | undefined = over
    ? undefined
    : readHumanAheadCut(self, intent, person.segments.length);
  const riding: IAutoMovieMotionHumanActionContext =
    over && previous !== undefined
      ? { ...own, carrier: prepareHumanCarrier(own, previous) }
      : own;
  const context: IAutoMovieMotionHumanActionContext = {
    ...riding,
    ...(over
      ? {}
      : {
          prepareDemands: prepareHumanAheadDemands(
            self,
            riding,
            person.segments.length,
          ),
        }),
    ...(cut === undefined ? {} : { cut }),
    entity: prepareEntity(self, playing, riding),
  };
  return { context, rebase, settle };

  // A cut can start an action after its time zero. Forces follow that clock.
  function rebase(
    placed: IAutoMovieMotionHumanActionContext,
    offset: number,
  ): IAutoMovieMotionHumanActionContext {
    return placed.offset === offset
      ? placed
      : { ...placed, offset, forces: prepareForces(offset) };
  }

  function settle(
    placed: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanActionContext {
    const settled: IAutoMovieMotionHumanActionContext = settleHumanContext(
      self,
      props.meetings,
      placed,
    );
    if (carrier === undefined || prior === undefined) return settled;
    const holds: IAutoMovieMotionHumanSegment.IHeld[] = person.holds
      .filter(({ source }) => source === undefined || prior.has(source.entry))
      .map((hold) =>
        hold.takenBy === undefined || prior.has(hold.takenBy)
          ? hold
          : { ...hold, end: Infinity, takenBy: undefined, riding: undefined },
      );
    const display: IAutoMovieMotionHumanComposed = composeHumanSegment(
      { ...person, overlays: priorOverlays, holds },
      { ...carrier, anchors: undefined },
    );
    const read: IAutoMovieMotionHumanActionContext = {
      ...settled,
      prop: prop(display),
    };
    return { ...read, entity: prepareEntity(self, playing, read) };
  }
}

/** Project a carried prop on the pose the overlay is laid over. */
function prepareCarrierBones(
  body: IAutoMovieMotionHumanBody,
  carrier: IAutoMovieMotionHumanComposed,
): (
  requested?: readonly AutoMovieHumanoidBone[],
) => (t: number) => IAutoMovieResolvedBones {
  const pose: ReturnType<typeof preparePosedHumanFrame> =
    preparePosedHumanFrame(body);
  return (requested) => {
    const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      requested,
    );
    return (t: number): IAutoMovieResolvedBones =>
      bones(pose(carrier.read(t).posture));
  };
}

/**
 * A placed action's context, for preparing it again on the placed film: a
 * mutual act reads the meeting and the timing its roles agreed while they were
 * placed, the first recorded that lies ahead of its own start, and records
 * none.
 */
function settleHumanContext(
  self: IHumanPerformanceState,
  meetings: HumanMeetingIndex,
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanActionContext {
  const { subject, offset: start, timing }: IAutoMovieMotionHumanActionContext =
    context;
  function cast(partner: Partner): readonly string[] {
    return humanPerformanceMeetingCast([
      subject,
      ...("subject" in partner ? [partner] : partner).map(
        (
          other: IAutoMovieMotionHumanActionContext.IPartner,
        ): string => other.subject,
      ),
    ]);
  }
  return {
    ...context,
    settled: true,
    meeting: (
      ...[kind, role, partner, window]: Parameters<
        IAutoMovieMotionHumanActionContext["meeting"]
      >
    ): IAutoMovieMotionMeeting => {
      const played: readonly string[] =
        partner === undefined ? [subject] : cast(partner);
      const kept: IAutoMovieMotionHumanPerformanceState.IMeetingRecord | undefined =
        meetings.last(kind.name, played, window);
      return kept !== undefined && kept.meeting.instants.relax > start
        ? kept.meeting
        : context.meeting(kind, role, partner, window);
    },
    ...(timing === undefined
      ? {}
      : {
          timing: (
            ...[act, role, partner, needs]: Parameters<typeof timing>
          ): IAutoMovieMotionJointTiming => {
            const played: readonly string[] = cast(partner);
            return (
              self.timings.find(
                (
                  record: IAutoMovieMotionHumanPerformanceState.IJointTimingRecord,
                ): boolean =>
                  record.act === act &&
                  humanPerformanceMeetingPlays(
                    record.roles.map(
                      ({
                        subject: of,
                      }: IAutoMovieMotionHumanPerformanceState.IJointRole): string =>
                        of,
                    ),
                    played,
                  ) &&
                  (record.agreed?.phases.at(-1)?.end ?? -Infinity) > start,
              )?.agreed ?? timing(act, role, partner, needs)
            );
          },
        }),
  };
}

/**
 * The other performers of a mutual act.
 */
type Partner = NonNullable<
  Parameters<IAutoMovieMotionHumanActionContext["meeting"]>[2]
>;

/**
 * For each person, in the performance's order, a partner of an open group whose
 * part still waits: the end of their placed actions, past which their last
 * placed pose is read held; none for any other.
 */
function waiting(
  self: IHumanPerformanceState,
  subject: string,
): readonly (number | undefined)[] {
  return self.people.map(
    ({
      performer,
      segments,
      intended,
    }: IAutoMovieMotionHumanSegment.IPerson): number | undefined =>
      performer.subject === subject ||
      self.meeting?.(performer.subject) === undefined ||
      intended.length <= segments.length
        ? undefined
        : (segments.at(-1)?.end ?? 0),
  );
}

/**
 * The carrier's motion on the overlay's own seconds.
 */
function beneath(
  carrier: IAutoMovieMotionHumanSegment,
  start: number,
): IAutoMovieMotionHumanPreparedPart {
  return {
    ...carrier.motion,
    tracks: retimeHumanPart(
      { ...carrier.motion, forces: [] },
      {
        offset: carrier.offset - start,
        scale: 1,
        sourceEnd: carrier.motion.end,
        targetEnd: carrier.motion.end,
      },
    ).tracks,
  };
}

/**
 * A planned entity's own reader, which the playing must declare it reads; any
 * other entity as the engine's frame reader takes it.
 */
function prepareEntity(
  self: IHumanPerformanceState,
  playing: IAutoMovieMotionHumanPlaying,
  context: IAutoMovieMotionHumanActionContext,
): (id: string) => IAutoMovieMotionEntityReader {
  const scope: IAutoMovieMotionEntityReader.IScope =
    prepareHumanFrameScope(context)();
  return (id: string): IAutoMovieMotionEntityReader => {
    const planned: IAutoMovieMotionEntityReader | undefined =
      self.entities.find(
        (
          each: IAutoMovieMotionHumanPerformanceState.IPlannedEntity,
        ): boolean => each.entity.id === id,
      )?.reader;
    if (planned === undefined) return scope.reader(id);
    if (playing.reads !== undefined && !playing.reads.includes(id))
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "reads",
        value: id,
        feasible: { kind: "alternatives", values: [...playing.reads] },
        reason: `the template reads the entity "${id}" without declaring it`,
        fix: "name the entity in the playing's reads, so the performance plans it first",
      });
    return planned;
  };
}
