import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionMovementGroup,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { countPlacedHumanActionOccurrences } from "../action-placement";
import { HUMAN_PROP_ADMISSION } from "../action-placement/HUMAN_PROP_ADMISSION";
import type { IHumanAdmissionReader } from "../action-placement/IHumanAdmissionReader";
import { prepareCarrier } from "../action-placement/prepareCarrier";
import { prepareHumanAheadDemands } from "../action-placement/prepareHumanAheadDemands";
import { readHumanAheadCut } from "../action-placement/readHumanAheadCut";
import { reader as humanPerformanceJointReader } from "../authored-motion-timing/human-performance-joint/reader";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareWithin as humanForcePrepareWithin } from "../force-exchange/human-force/prepareWithin";
import { HumanPerformancePlaceAction } from "../human-performance-reading/HumanPerformancePlaceAction";
import { HumanPerformancePlacePerformer } from "../human-performance-reading/HumanPerformancePlacePerformer";
import { HumanPerformancePlaceProp } from "../human-performance-reading/HumanPerformancePlaceProp";
import { reader as humanPerformanceMeetingReader } from "../human-performance-reading/human-performance-meeting/reader";
import { params as humanPerformanceStyleParams } from "../human-performance-reading/human-performance-style/params";
import { skill as humanPerformanceStyleSkill } from "../human-performance-reading/human-performance-style/skill";
import { readHumanPerformancePerson } from "../human-performance-reading/readHumanPerformancePerson";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanPlaying } from "../instrument-performance/readHumanPlaying";
import { HUMAN_PERFORMANCE_PROP_MATERIAL } from "../material-contact/site/HUMAN_PERFORMANCE_PROP_MATERIAL";
import type { IHumanPerformancePropMaterialReader } from "../material-contact/site/IHumanPerformancePropMaterialReader";
import { prepareHumanGroupWays } from "../motion-compiler/movement/group/prepareHumanGroupWays";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import { prepareHumanPlaceCue } from "../performance-cues/prepareHumanPlaceCue";
import { readHumanPerformanceInstant } from "../performance-layers/readHumanPerformanceInstant";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanPlacementDependency } from "../performance-state/IHumanPlacementDependency";
import { HUMAN_PERFORMANCE_PROP_FLIGHT } from "../prop-flight/HUMAN_PERFORMANCE_PROP_FLIGHT";
import type { IHumanPerformancePropFlightReader } from "../prop-flight/IHumanPerformancePropFlightReader";
import { prepareHumanCarrier } from "../reference-frames/prepareHumanCarrier";
import { series as humanSkillSeries } from "../striking-timing/human-skill/series";
import { stream as humanSkillStream } from "../striking-timing/human-skill/stream";
import type { IHumanReadJournal } from "./prepare-human-context/IHumanReadJournal";
import type { IPropRead } from "./prepare-human-context/IPropRead";
import type { IProps as IPrepareHumanContextProps } from "./prepare-human-context/IProps";
import type { IResult as IPrepareHumanContextResult } from "./prepare-human-context/IResult";
import { beneath } from "./prepare-human-context/beneath";
import { prepareCarrierBones } from "./prepare-human-context/prepareCarrierBones";
import { prepareEntity } from "./prepare-human-context/prepareEntity";
import { prepareHumanReadJournal } from "./prepare-human-context/prepareHumanReadJournal";
import { prepareLaidOnBones } from "./prepare-human-context/prepareLaidOnBones";
import { settleHumanContext } from "./prepare-human-context/settleHumanContext";
import { waiting } from "./prepare-human-context/waiting";
import { prepareHumanAimPerformer } from "./prepareHumanAimPerformer";
import { prepareHumanAimTarget } from "./prepareHumanAimTarget";
import { prepareTravelPeers } from "./prepareTravelPeers";

/**
 * What one placed intent prepares from: its performer's entry state and the
 * performance's readers, each a closure over data alone.
 */
export function prepareHumanContext(
  self: IHumanPerformanceState,
  props: IPrepareHumanContextProps,
): IPrepareHumanContextResult {
  const { intent, person, playing, params, entry, previous, over } = props;
  const dependency: IHumanPlacementDependency | undefined =
    self.placement?.active;
  let needsSettle: ReturnType<IPrepareHumanContextResult["settlementDependency"]>;
  // The live reads a placement can check again in settlement. An overlay's
  // settlement reads its props on another display, so it journals none.
  let journal: IHumanReadJournal | undefined;
  function depend(cause: NonNullable<typeof needsSettle>): void {
    needsSettle ??= cause;
    if (cause !== "performer") journal?.forgo();
  }
  let collecting: boolean = !over;
  const propReads: Map<string, IPropRead> = new Map();
  if (dependency !== undefined && (over || person.layers.length !== 0))
    dependency.readOpaque = true;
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
  const rawTravelPeers:
    | ReturnType<typeof prepareTravelPeers>
    | undefined =
    "avoid" in params && params.avoid !== undefined
      ? prepareTravelPeers(self, intent.subject)
      : undefined;
  const aiming: IAutoMovieMotionHumanPerformanceAim.IOwn =
    prepareHumanAimPerformer(body, prepareOwnBones, intent.subject);
  const within: ReturnType<typeof humanForcePrepareWithin> =
    humanForcePrepareWithin(self.forces, intent.subject);
  function prepareForces(
    offset: number,
  ): NonNullable<IAutoMovieMotionHumanActionContext["forces"]> {
    return (
      start: number,
      end: number,
    ): readonly IAutoMovieMotionHumanForce[] => {
      depend("forces");
      if (dependency !== undefined) dependency.readForces = true;
      return within(offset + start, offset + end);
    };
  }
  function trackPropReader(
    subject: string,
    reader: IHumanPerformancePropMaterialReader & IHumanPerformancePropFlightReader,
  ): IHumanPerformancePropMaterialReader & IHumanPerformancePropFlightReader {
    let record: IPropRead | undefined = propReads.get(subject);
    if (record === undefined) {
      record = {
        subject,
        maxFrameTime: -Infinity,
        maxStateTime: -Infinity,
        dynamic: false,
      };
      propReads.set(subject, record);
    }
    const own: IPropRead = record;
    const material = reader[HUMAN_PERFORMANCE_PROP_MATERIAL];
    const flight = reader[HUMAN_PERFORMANCE_PROP_FLIGHT];
    function wrapSite<
      Site extends (t: number, ...rest: never[]) => unknown,
    >(site: Site): Site {
      return ((t: number, ...rest: never[]): unknown => {
        if (t > own.maxFrameTime) own.maxFrameTime = t;
        return site(t, ...rest);
      }) as Site;
    }
    const tracked: IHumanPerformancePropMaterialReader & IHumanPerformancePropFlightReader & IHumanAdmissionReader = {
      ...reader,
      frame: (t: number) => {
        if (t > own.maxFrameTime) own.maxFrameTime = t;
        return reader.frame(t);
      },
      ...(reader.snapshot === undefined
        ? {}
        : {
            snapshot: (t: number) => {
              if (t > own.maxFrameTime) own.maxFrameTime = t;
              return reader.snapshot!(t);
            },
          }),
      ...(reader.prepareSite === undefined
        ? {}
        : {
            prepareSite: (id: string) => wrapSite(reader.prepareSite!(id)),
          }),
      ...(reader.prepareSites === undefined
        ? {}
        : {
            prepareSites: (ids: readonly string[]) => {
              const readSites = reader.prepareSites!(ids);
              return (t: number) => {
                if (t > own.maxFrameTime) own.maxFrameTime = t;
                return readSites(t);
              };
            },
          }),
      ...(reader.restsThrough === undefined
        ? {}
        : {
            restsThrough: (...args) => {
              own.dynamic = true;
              return reader.restsThrough!(...args);
            },
          }),
      ...(reader.launchAt === undefined
        ? {}
        : {
            launchAt: (t: number) => {
              if (t > own.maxStateTime) own.maxStateTime = t;
              return reader.launchAt!(t);
            },
          }),
      ...(reader.flightApproach === undefined
        ? {}
        : {
            flightApproach: (...args) => {
              own.dynamic = true;
              return reader.flightApproach!(...args);
            },
          }),
      ...(reader.mountAt === undefined
        ? {}
        : {
            mountAt: (t: number) => {
              if (t > own.maxStateTime) own.maxStateTime = t;
              return reader.mountAt!(t);
            },
          }),
      ...(reader.holderAt === undefined
        ? {}
        : {
            holderAt: (t: number) => {
              if (t > own.maxStateTime) own.maxStateTime = t;
              return reader.holderAt!(t);
            },
          }),
      ...(reader.gripClosesAt === undefined
        ? {}
        : {
            gripClosesAt: (who: string, t: number) => {
              if (t > own.maxStateTime) own.maxStateTime = t;
              return reader.gripClosesAt!(who, t);
            },
          }),
      ...(reader.wearerAt === undefined
        ? {}
        : {
            wearerAt: (t: number) => {
              if (t > own.maxStateTime) own.maxStateTime = t;
              return reader.wearerAt!(t);
            },
          }),
      ...(reader.state === undefined
        ? {}
        : {
            state: (t: number) => {
              if (t > own.maxStateTime) own.maxStateTime = t;
              return reader.state!(t);
            },
          }),
      ...(material === undefined
        ? {}
        : {
            [HUMAN_PERFORMANCE_PROP_MATERIAL]: {
              fixed: material.fixed,
              snapshot: (t: number) => {
                if (t > own.maxFrameTime) own.maxFrameTime = t;
                return material.snapshot(t);
              },
              prepareSite: (id: string) => wrapSite(material.prepareSite(id)),
            },
          }),
      ...(flight === undefined
        ? {}
        : {
            [HUMAN_PERFORMANCE_PROP_FLIGHT]: () => {
              own.dynamic = true;
              return flight();
            },
          }),
    };
    // A wrapper that overrides frame or rest must not inherit the original
    // reader's proof. Keep it off spreads and off overlay-specific readers.
    if (collecting)
      Object.defineProperty(tracked, HUMAN_PROP_ADMISSION, {
        value: (
          check: Parameters<NonNullable<IHumanAdmissionReader[typeof HUMAN_PROP_ADMISSION]>>[0],
        ): number | undefined => {
          const failure: number | undefined = check(reader);
          if (!collecting) return failure;
          if (failure === undefined)
            (own.admissions ??= []).push((): boolean => check(reader) === undefined);
          else own.dynamic = true;
          return failure;
        },
      });
    return tracked;
  }
  function prop(
    carrier?: IAutoMovieMotionHumanComposed,
  ): IAutoMovieMotionHumanActionContext["prop"] {
    return HumanPerformancePlaceProp(
      self,
      intent.subject,
      carrier === undefined ? undefined : prepareCarrierBones(body, carrier),
      named,
      entry,
      prepareOwnBones,
      over ? undefined : prepareLaidOnBones(person),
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
  const rawCue: ReturnType<typeof prepareHumanPlaceCue> = prepareHumanPlaceCue(
    self,
    named,
  );
  const rawPerformer: ReturnType<typeof HumanPerformancePlacePerformer> =
    HumanPerformancePlacePerformer(
      self,
      intent.subject,
      prepareOwnBones,
      meetings,
      named,
    );
  const rawProp: IAutoMovieMotionHumanActionContext["prop"] = prop(
    carrier?.composed,
  );
  if (!over) journal = prepareHumanReadJournal(self, rawPerformer, rawProp);
  const rawMeeting: ReturnType<typeof humanPerformanceMeetingReader> =
    humanPerformanceMeetingReader(
      self,
      intent.subject,
      body,
      entry,
      origin,
      name,
      props.meetings,
      intent.anchor,
    );
  const rawTiming: ReturnType<typeof humanPerformanceJointReader> =
    humanPerformanceJointReader(self, intent.subject, origin, (
      partner,
      start,
      measure,
    ) => {
      if (partner.subject === intent.subject)
        return { success: true, value: context };
      const person: IAutoMovieMotionHumanSegment.IPerson =
        readHumanPerformancePerson(self, partner.subject);
      const next: IAutoMovieIntent | undefined = person.intended[person.segments.length];
      const expected: AutoMovieMotionHumanActionKey = measure.action(partner);
      if (next === undefined || next.capability !== expected)
        return refuseHumanMotion({
          performer: partner.subject,
          kind: "participant",
          axis: "roles",
          value: partner.subject,
          reason: `${partner.subject} must enter ${expected} as ${partner.role}, but its next action is ${next?.capability ?? "absent"}`,
          fix: "place earlier actions before the shared act and give each partner its expected part",
        }, start);
      const playing: IAutoMovieMotionHumanPlaying = readHumanPlaying(next);
      const over: boolean = next.parameters?.over === true;
      const carried = prepareCarrier(self, person, next, props.entries, over)(start);
      if (!carried.success) return carried;
      const admitted = carried.value.admit(start);
      if (!admitted.success) return admitted;
      const pending: IPrepareHumanContextResult = prepareHumanContext(self, {
        intent: next,
        person,
        playing,
        params: humanPerformanceStyleParams(next.capability, playing.params, person.performer.style),
        entry: carried.value.entry(start, undefined),
        start,
        entries: props.entries,
        previous: carried.value.previous,
        over,
        meetings: props.meetings,
      });
      return { success: true, value: pending.context };
    });
  const rawAction: ReturnType<typeof HumanPerformancePlaceAction> =
    HumanPerformancePlaceAction(self, named);
  const own: IAutoMovieMotionHumanActionContext = {
    subject: intent.subject,
    body,
    params,
    skill: humanPerformanceStyleSkill(person.performer, name, person.skill),
    ...(person.performer.style?.seed === undefined
      ? {}
      : { styleSeed: person.performer.style.seed }),
    dominance: person.dominance,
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
    time: (at: AutoMovieMotionHumanScheduledInstant) => {
      if (typeof at !== "number") {
        depend("scheduledTime");
        if (dependency !== undefined) dependency.readOpaque = true;
      }
      return readHumanPerformanceInstant(self, at, props.entries);
    },
    prepareAim: (
      target: IAutoMovieMotionTarget,
    ): ReturnType<IAutoMovieMotionHumanActionContext["prepareAim"]> => {
      if (target.kind === "prop") depend("propAim");
      else if (target.kind === "person" && target.subject !== intent.subject)
        depend("personAim");
      if (dependency !== undefined) dependency.readOpaque = true;
      const read: ReturnType<typeof prepareHumanAimTarget> =
        prepareHumanAimTarget(self, target, aiming, meetings);
      return (t: number): ReturnType<typeof read> =>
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
    cue: rawCue,
    obstacles: (): readonly IAutoMovieMotionHumanObstacle[] => self.obstacles,
    ...(rawTravelPeers === undefined
      ? {}
      : {
          prepareTravelPeers: (
            ...args: Parameters<typeof rawTravelPeers>
          ): ReturnType<typeof rawTravelPeers> => {
            const peers = rawTravelPeers(...args);
            // Peers absent here can be placed into the path by settlement.
            journal?.forgo();
            if (peers.length !== 0) depend("travelPeers");
            return peers;
          },
        }),
    // A group reads its members' authored performers alone, which settlement
    // never changes, so the read depends on nothing placed.
    prepareGroupWay: (
      group: IAutoMovieMotionMovementGroup,
      subject: string,
    ): ReturnType<NonNullable<IAutoMovieMotionHumanActionContext["prepareGroupWay"]>> => {
      const ways: ReturnType<typeof prepareHumanGroupWays> =
        prepareHumanGroupWays(self, group);
      if (!ways.success) return ways;
      const way: IAutoMovieMotionHumanFormationTrajectory | undefined =
        ways.value.get(subject);
      return way !== undefined
        ? { success: true, value: way }
        : refuseHumanMotion({
            kind: "participant",
            performer: subject,
            axis: "frame.subject",
            value: subject,
            reason: `${subject} is not a member of the group the frame names`,
            fix: "name a member of the group",
          });
    },
    performer(
      this: IAutoMovieMotionHumanActionContext | undefined,
      subject: string,
    ): ReturnType<typeof rawPerformer> {
      const reader: ReturnType<typeof rawPerformer> = rawPerformer(subject, this?.notice);
      if (subject !== intent.subject) {
        depend("performer");
        dependency?.readPerformers.add(subject);
        return journal?.performer(subject, reader) ?? reader;
      }
      // For the performer itself, `body`, `dominance`, and `prepareBones` read
      // only the immutable entry state; only live `root`/`posture` reads depend
      // on settlement.
      return {
        ...reader,
        root: (t: number) => {
          depend("ownRoot");
          return reader.root(t);
        },
        ...(reader.posture === undefined
          ? {}
          : {
              posture: (t: number) => {
                depend("ownPosture");
                return reader.posture!(t);
              },
            }),
      };
    },
    prop: (subject: string): ReturnType<typeof rawProp> => {
      if (dependency !== undefined) dependency.readOpaque = true;
      const reader: ReturnType<typeof rawProp> = rawProp(subject);
      return trackPropReader(
        subject,
        (journal?.prop(subject, reader) ?? reader) as IHumanPerformancePropMaterialReader & IHumanPerformancePropFlightReader,
      );
    },
    meeting: (
      ...args: Parameters<typeof rawMeeting>
    ): ReturnType<typeof rawMeeting> => {
      const partner = args[2];
      const hasPartners: boolean =
        partner !== undefined && ("subject" in partner || partner.length > 0);
      const result: ReturnType<typeof rawMeeting> = rawMeeting(...args);
      // A meeting reads its partners' records, which the journal cannot
      // read again.
      journal?.forgo();
      if (
        !hasPartners ||
        !result.success ||
        (result.warnings !== undefined && result.warnings.length > 0)
      )
        depend("meeting");
      if (dependency !== undefined) dependency.readOpaque = true;
      return result;
    },
    timing: (
      ...args: Parameters<typeof rawTiming>
    ): ReturnType<typeof rawTiming> => {
      depend("jointTiming");
      if (dependency !== undefined) dependency.readOpaque = true;
      return rawTiming(...args);
    },
    action: (
      ...args: Parameters<typeof rawAction>
    ): ReturnType<typeof rawAction> => {
      depend("action");
      if (dependency !== undefined) dependency.readOpaque = true;
      return rawAction(...args);
    },
  };
  const cut: IAutoMovieMotionHumanActionContext.ICut | undefined = over
    ? undefined
    : readHumanAheadCut(self, intent, person.segments.length);
  const riding: IAutoMovieMotionHumanActionContext =
    over && previous !== undefined
      ? { ...own, carrier: prepareHumanCarrier(own, previous) }
      : own;
  const rawDemands: ReturnType<typeof prepareHumanAheadDemands> | undefined =
    over
      ? undefined
      : prepareHumanAheadDemands(
          self,
          riding,
          person.segments.length,
          (): void => {
            depend("aheadDemand");
            if (dependency !== undefined) dependency.readOpaque = true;
          },
        );
  const context: IAutoMovieMotionHumanActionContext = {
    ...riding,
    // The declaration is fixed. Only a live target read through this
    // context's aim, performer or prop reader can invalidate its frame.
    ...(rawDemands === undefined ? {} : {
      prepareDemands: rawDemands,
      presentation: rawDemands.presentation,
    }),
    ...(cut === undefined ? {} : { cut }),
    entity: prepareEntity(self, playing, riding, (
      id: string,
      planned: boolean,
    ): void => {
      // A declared plan is pure over film time for this build. Replanning
      // propagates its cue changes before the next placement pass. A frame
      // resolved from live people or props has no such guarantee.
      if (planned) dependency?.readEntities.add(id);
      else {
        depend("entity");
        if (dependency !== undefined) dependency.readOpaque = true;
      }
    }),
  };
  return {
    context,
    rebase,
    settle,
    settlementDependency: (): typeof needsSettle => needsSettle,
    readProps: (): readonly IPropRead[] => {
      collecting = false;
      return [...propReads.values()];
    },
    recheckReads: (): (() => boolean) | undefined => journal?.recheck(),
  };

  // A cut can start an action after its time zero. Forces follow that clock.
  function rebase(
    placed: IAutoMovieMotionHumanActionContext,
    offset: number,
  ): IAutoMovieMotionHumanActionContext {
    return placed.offset === offset
      ? placed
      : { ...placed, offset, forces: prepareForces(offset) };
  }

  function settle<T>(
    placed: IAutoMovieMotionHumanActionContext,
    read: (context: IAutoMovieMotionHumanActionContext) => T,
  ): T {
    try {
      return read(settledContext(placed));
    } finally {
      journal?.forgo();
    }
  }

  function settledContext(
    placed: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanActionContext {
    const settled: IAutoMovieMotionHumanActionContext = settleHumanContext(
      self,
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
