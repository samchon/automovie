import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAudit,
  IAutoMovieMotionHumanAuditContact,
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditRange,
  IAutoMovieMotionHumanAuditTiming,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPropOutcome,
  IAutoMovieMotionHumanSimulation,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieMotionHumanWater,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { personContactSupport } from "../law/personContactSupport";
import { prepareHumanGroundFrame } from "../floor-contact-audit/prepareHumanGroundFrame";
import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import { runHumanMotionAudit } from "./runHumanMotionAudit";
import { HUMAN_AUDIT_PLANT_SPEED } from "../floor-contact-audit/HUMAN_AUDIT_PLANT_SPEED";
import { measureHumanAuditFootContact } from "../floor-contact-audit/measureHumanAuditFootContact";
import type { IHumanAuditPartners } from "../collider-audit/IHumanAuditPartners";
import { measureHumanAuditPartnerPair } from "../collider-audit/measureHumanAuditPartnerPair";
import { placeHumanAuditPartners } from "../collider-audit/placeHumanAuditPartners";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import { measureHumanAuditJointRange } from "../joint-range-audit/measureHumanAuditJointRange";
import { measureHumanAuditUnloadedRange } from "../joint-range-audit/measureHumanAuditUnloadedRange";
import { HUMAN_AUDIT_TURN_SNAP } from "../motion-continuity-audit/HUMAN_AUDIT_TURN_SNAP";
import { measureHumanAuditBoneSpin } from "../motion-continuity-audit/measureHumanAuditBoneSpin";
import { HUMAN_AUDIT_STATIC_SUPPORT_SHARE } from "../support-balance-audit/HUMAN_AUDIT_STATIC_SUPPORT_SHARE";
import { measureHumanAuditStatics } from "../support-balance-audit/measureHumanAuditStatics";
import { readHumanAuditTimingFaults } from "../motion-audit-timing/readHumanAuditTimingFaults";
import { prepareHumanAuditFilmTime } from "../motion-audit-timing/prepareHumanAuditFilmTime";
import { prepareHumanVerdictsSpan } from "../motion-audit-timing/prepareHumanVerdictsSpan";
import { readHumanAuditUnsolvedIntervals } from "../motion-audit-timing/readHumanAuditUnsolvedIntervals";
import { solvedHumanAuditSpans } from "../motion-audit-timing/solvedHumanAuditSpans";
import { isHumanVerdictAirborne } from "./isHumanVerdictAirborne";

/** Read each physical bound over the requested film span. */
export function readHumanMotionVerdicts(
  performance: IAutoMovieMotionHumanVerdicts.IPerformance,
  rate: number,
  span?: IAutoMovieMotionHumanVerdicts.IOfSpan,
): IAutoMovieMotionHumanVerdicts.IReport {
  const start: number = span?.start ?? 0;
  const end: number = span?.end ?? performance.end;
  AutoMovieMotionHumanRefusal.Bound.within(
    "span.from",
    start,
    0,
    performance.end,
    "s",
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "span.to",
    end,
    start,
    performance.end,
    "s",
  );
  const simulations: readonly IAutoMovieMotionHumanSimulation[] =
    performance.simulations?.() ?? [];
  const people: IAutoMovieMotionHumanVerdicts.IPerformance["performers"] =
    performance.performers;
  const played: readonly IPlayed[] = people.map((person): IPlayed => {
    const { subject, body } = person;
    const segments: readonly IAutoMovieMotionHumanVerdicts.ISegment[] =
      performance.segments(subject);
    const spans: readonly IAuditAction[] = segments.map(auditAction);
    return {
      subject,
      segments,
      spans,
      audit: simulations.length === 0
        ? spans
        : solvedHumanAuditSpans(spans, subject, body, simulations),
      water: prepareInWater(segments),
    };
  });
  const film: IAutoMovieMotionHumanAuditMotion = prepareMotion(
    performance,
    played,
  );
  const motion: IAutoMovieMotionHumanAuditMotion = prepareHumanVerdictsSpan(
    film,
    start,
    end,
  );
  const { duration, absolute }: ReturnType<typeof prepareHumanAuditFilmTime> =
    prepareHumanAuditFilmTime(start, end);
  // Range and unloaded read the canonical pose.
  const posed: IAutoMovieMotionHumanAuditRange.IPosed = {
    end: duration,
    pose: (subject: string): ((t: number) => IAutoMoviePose) => {
      const read: (t: number) => IAutoMoviePose = performance.pose(subject);
      return (t: number): IAutoMoviePose => read(absolute(t));
    },
  };
  const findings: IAutoMovieMotionHumanVerdicts.IFinding[] = [];
  function measured(
    subject: string,
    place: (t: number) => Place,
    check: string,
    measure: IAutoMovieMotionHumanAuditMeasure,
    limit: number,
  ): IAutoMovieMotionHumanVerdicts.IFinding[] {
    return measure.value > limit + 1e-9
      ? [
          {
            check,
            subject,
            ...place(absolute(measure.time)),
            value: measure.value,
            limit,
            time: absolute(measure.time),
            where: measure.where,
          },
        ]
      : [];
  }

  // Each person's actions, and the reader of the one a second lies in.
  const places: readonly ((t: number) => Place)[] = played.map(
    ({ segments }) => preparePlace(segments),
  );
  for (let p: number = 0; p < people.length; ++p) {
    const person = people[p]!;
    const who: string = person.subject;
    const { segments, spans }: IPlayed = played[p]!;
    const place: (t: number) => Place = places[p]!;
    const airborne: boolean = isHumanVerdictAirborne(segments);
    for (const fault of readHumanAuditTimingFaults(spans))
      findings.push({
        check: "timing",
        subject: who,
        act: "",
        instance: 0,
        value: 0,
        limit: 0,
        time: 0,
        where: fault,
      });
    const report: IAutoMovieMotionHumanAudit.IReport =
      runHumanMotionAudit(motion, who, person.body, {
        rate,
        limits: airborne
          ? { floor: null, slip: null, lift: null, balance: null }
          : {},
      });
    for (const finding of report.findings)
      findings.push(
        ...measured(who, place, finding.check, finding, finding.limit),
      );
    if (!airborne) {
      // A foot the solver owns is judged by the solver's contacts: the
      // plant, skate and unloaded readings run outside those spans only.
      for (const unsolved of readHumanAuditUnsolvedIntervals(
        simulations,
        who,
        start,
        end,
      )) {
        const piece: IAutoMovieMotionHumanAuditMotion =
          prepareHumanVerdictsSpan(film, unsolved.start, unsolved.end);
        const contact: IAutoMovieMotionHumanAuditContact.IResult =
          measureHumanAuditFootContact(
            piece,
            who,
            person.body,
            rate,
          );
        const pose: IAutoMovieMotionHumanAuditRange.IPosed["pose"] = (
          subject: string,
        ): ((t: number) => IAutoMoviePose) => {
          const read: (t: number) => IAutoMoviePose = posed.pose(subject);
          return (t: number): IAutoMoviePose =>
            read(unsolved.start - start + t);
        };
        for (const [check, reading, limit] of [
          ["skate", contact.skate, HUMAN_AUDIT_PLANT_SPEED],
          ["loose", contact.loose, HUMAN_AUDIT_PLANT_SPEED],
          ["afloat", contact.afloat, HUMAN_FOOT_BEARING],
          [
            "unloaded",
            measureHumanAuditUnloadedRange(
              piece,
              { end: unsolved.end - unsolved.start, pose },
              who,
              rate,
            ).overshoot,
            AutoMovieEngineFilmTolerance.RANGE,
          ],
        ] as const)
          findings.push(
            ...measured(
              who,
              place,
              check,
              {
                ...reading,
                time: unsolved.start - start + reading.time,
              },
              limit,
            ),
          );
      }
      findings.push(
        ...measured(
          who,
          place,
          "statics",
          measureHumanAuditStatics(
            motion,
            who,
            person.body,
            rate,
          ),
          HUMAN_AUDIT_STATIC_SUPPORT_SHARE *
            person.body.measure.stature,
        ),
      );
    }
    findings.push(
      ...measured(
        who,
        place,
        "range",
        measureHumanAuditJointRange(posed, who, rate).overshoot,
        AutoMovieEngineFilmTolerance.RANGE,
      ),
      ...measured(
        who,
        place,
        "turn",
        measureHumanAuditBoneSpin(motion, who).turn,
        HUMAN_AUDIT_TURN_SNAP,
      ),
    );
  }
  // Each person is placed once at every sample for all their partners; only
  // the pairs whose boxes meet are read, in pair order, as a pair apart at
  // every sample reads no depth.
  const times: number[] = readHumanAuditSampleTimes(0, motion.end, rate);
  const { placed, candidates }: IHumanAuditPartners = placeHumanAuditPartners(
    motion,
    people,
    times,
  );
  for (const { one, other, meets } of candidates)
    findings.push(
      ...measured(
        `${people[one]!.subject}+${people[other]!.subject}`,
        places[one]!,
        "partner",
        measureHumanAuditPartnerPair(
          placed[one]!,
          placed[other]!,
          times,
          meets,
        ).worst,
        AutoMovieEngineFilmTolerance.SELF,
      ),
    );

  // Every launched prop's flights, those still airborne at the end apart.
  const launched: string[] = [];
  for (const { segments } of played)
    for (const s of segments)
      for (const l of s.motion.launches)
        if (!launched.includes(l.prop)) launched.push(l.prop);
  const unended: string[] = [];
  for (const prop of launched)
    for (const f of performance.flights(prop)) {
      const last: IAutoMovieMotionHumanPropOutcome.ILeg | undefined =
        f.legs?.at(-1);
      if (
        f.supersededAt === undefined &&
        (f.end === Infinity ||
          (last?.segment.kind === "flight" && last.end === Infinity))
      )
        unended.push(`${prop}@${f.launch.toFixed(3)}`);
    }
  return { clean: findings.length === 0, findings, unended };
}

/**
 * The action a finding lies in.
 */
type Place = Pick<IAutoMovieMotionHumanVerdicts.IFinding, "act" | "instance">;

/**
 * The action that has taken a person over at a film second, and which of its
 * name it is.
 */
function preparePlace(
  spans: readonly IAutoMovieMotionHumanVerdicts.ISegment[],
): (t: number) => Place {
  const places: readonly Place[] = spans.map(
    (span): Place => ({
      act: span.name,
      instance: spans.filter(
        (s): boolean => s.id === span.id && s.index <= span.index,
      ).length,
    }),
  );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      spans.length,
      (index: number): number => spans[index]!.entryTime,
    );
  return (t: number): Place => {
    return places[after(t) - 1] ?? { act: "", instance: 0 };
  };
}

/**
 * Whether an action carries a person in water at a film second: the action that
 * has taken the body over names its water in its params, as the surface's world
 * height (`IAutoMovieMotionHumanAquatic.IParams.water`) or as the water itself
 * (`IAutoMovieMotionHumanSwimImmersed.IParams.water`), so the water, not a
 * floor, bears the body.
 */
function prepareInWater(
  spans: readonly IAutoMovieMotionHumanVerdicts.ISegment[],
): (t: number) => boolean {
  const entered: readonly IWateredSpan[] = spans.map(
    ({ entryTime, params }): IWateredSpan => ({
      time: entryTime,
      present: surface((params as IWatered).water),
    }),
  );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      entered.length,
      (index: number): number => entered[index]!.time,
    );
  return (t: number): boolean => entered[after(t) - 1]?.present ?? false;
}

interface IWateredSpan {
  time: number;
  present: boolean;
}

/**
 * Whether a params' water names a surface: a height, or a water with one.
 */
function surface(water: IWatered["water"]): boolean {
  return (
    typeof water === "number" ||
    (water !== undefined && water.surface !== undefined)
  );
}

/**
 * An action's params as the water reading sees them.
 */
interface IWatered {
  /**
   * The water, by its surface's world height or as the water itself.
   */
  water?: WaterParam;
}

/**
 * The two shipped ways an action names its water.
 */
type WaterParam = number | Partial<IAutoMovieMotionHumanWater>;

/**
 * The performance as the motion the audits read.
 */
function prepareMotion(
  performance: IAutoMovieMotionHumanVerdicts.IPerformance,
  played: readonly IPlayed[],
): IAutoMovieMotionHumanAuditMotion {
  function person(subject: string): IPlayed {
    return played.find((entry): boolean => entry.subject === subject)!;
  }
  return {
    end: performance.end,
    segments: (
      subject: string,
    ): readonly IAutoMovieMotionHumanAuditMotion.ISpan[] => person(subject).audit,
    support: (
      support: IAutoMovieMotionHumanContactWindow.ISupport,
    ): ((t: number) => IAutoMovieRigidTransform) => {
      if (support.kind === "ground") {
        const frame: IAutoMovieRigidTransform = prepareHumanGroundFrame(support);
        return (): IAutoMovieRigidTransform => ({
          position: { ...frame.position },
          rotation: { ...frame.rotation },
        });
      }
      // A contact on a moving part rides the part's frame, not the prop's.
      if (support.kind === "prop") {
        const { subject, point }: typeof support = support;
        return point !== undefined && performance.site !== undefined
          ? performance.site(subject, point)
          : performance.prop(subject);
      }
      const destination: ReturnType<typeof personContactSupport> =
        personContactSupport(support);
      const bone: AutoMovieHumanoidBone =
        destination.type === "bone"
          ? destination.bone
          : performance.performers.find(
              (
                p: IAutoMovieMotionHumanVerdicts.IPerformance["performers"][number],
              ): boolean => p.subject === support.subject,
            )!.body.surfaces.regions[destination.region].bone;
      const place: number = AutoMovieEngineBoneIndex[bone];
      const carried: (t: number) => IAutoMovieResolvedBones =
        performance.bones(support.subject);
      return (t: number): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.bone(carried(t)[place]!);
    },
    water: (subject: string): ((t: number) => boolean) => person(subject).water,
    bones: performance.bones.bind(performance),
  };
}

/**
 * A performer's prepared declarations and the spans their audits read.
 */
interface IPlayed {
  subject: string;
  segments: readonly IAutoMovieMotionHumanVerdicts.ISegment[];
  spans: readonly IAuditAction[];
  audit: readonly IAutoMovieMotionHumanAuditMotion.ISpan[];
  water: (t: number) => boolean;
}

interface IAuditAction extends Omit<
  IAutoMovieMotionHumanAuditMotion.ISpan,
  "plan"
> {
  plan: IAutoMovieMotionHumanAuditMotion.ISpanPlan &
    IAutoMovieMotionHumanAuditTiming.ISpanPlan;
}

/**
 * Adapt the prepared motion's declarations once, keeping windows on the
 * action clock for clipping, simulation overrides and balance.
 */
function auditAction({
  name,
  offset,
  entryTime,
  end,
  motion,
}: IAutoMovieMotionHumanVerdicts.ISegment): IAuditAction {
  return {
    name,
    offset,
    entryTime,
    end,
    plan: {
      end: motion.end,
      events: motion.events,
      contacts: motion.contacts,
      ...(motion.decisive === undefined ? {} : { contact: motion.decisive }),
      ...(motion.physical === undefined ? {} : { physical: motion.physical }),
      ...(motion.physicalWindow === undefined
        ? {}
        : { physicalWindow: motion.physicalWindow }),
      ...(motion.balanceWindow === undefined
        ? {}
        : { balanceWindow: motion.balanceWindow }),
    },
  };
}
