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

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { personContactSupport } from "../law/internal/personContactSupport";
import { prepareHumanGroundFrame } from "../law/internal/prepareHumanGroundFrame";
import { HUMAN_FOOT_BEARING } from "../posture/internal/HUMAN_FOOT_BEARING";
import { AutoMovieMotionHumanAudit } from "./internal/AutoMovieMotionHumanAudit";
import { AutoMovieMotionHumanAuditContact } from "./internal/AutoMovieMotionHumanAuditContact";
import { AutoMovieMotionHumanAuditPartner } from "./internal/AutoMovieMotionHumanAuditPartner";
import { AutoMovieMotionHumanAuditRange } from "./internal/AutoMovieMotionHumanAuditRange";
import { AutoMovieMotionHumanAuditSpin } from "./internal/AutoMovieMotionHumanAuditSpin";
import { AutoMovieMotionHumanAuditStatics } from "./internal/AutoMovieMotionHumanAuditStatics";
import { AutoMovieMotionHumanAuditTiming } from "./internal/AutoMovieMotionHumanAuditTiming";
import { prepareHumanVerdictsSpan } from "./internal/prepareHumanVerdictsSpan";
import { solvedHumanAuditSpans } from "./internal/solvedHumanAuditSpans";

/**
 * The verdict report of a performance: every physical bound that holds for any
 * human motion whatever it means to do, read on the film a composition gives,
 * with each finding placed on the performer and the action it happens in.
 *
 * A composition that plans is not yet a composition that performs well: a hand
 * may pass through a hip, a foot may skate. A production checks its own scene
 * with this report before it looks at a single frame, and a scene is accepted
 * only when the report is clean, a cited signature value holds
 * (`AutoMovieMotionHumanSignature`) and the stills show no flaw.
 *
 * ```ts
 * const report = AutoMovieMotionHumanVerdicts.read(performance);
 * if (!report.clean)
 *   throw new Error(AutoMovieMotionHumanVerdicts.describe(report));
 * ```
 *
 * The bounds, the ones the vocabulary's own sweep holds every action to:
 *
 * - `timing`: every declared contact window and event is well formed.
 * - `tangle`: no part of a body passes more than 10 mm into another part of it
 *   (the skin's give where a hand rests on the body).
 * - `floor`, `slip`, `lift`: nothing sinks under the floor, and a planted foot
 *   neither slides nor leaves it: within the skin's 10 mm give under the floor
 *   and off it, and within 5 mm of slide, which an eye catches. The floor is the ground the
 *   person's bearing contacts declare (a bank, a slope), none while a prop or a
 *   partner bears them or an action carries them in water (its params name the
 *   water); a foot planted on a prop or a person is read in that support's
 *   frame, so a deck, tread or saddle carries it.
 * - `jump`, `reversal`, `speed`: every joint centre travels a continuous path
 *   with no out-and-back spike and no impossible speed.
 * - `balance`: while both feet alone bear the body, its extrapolated centre of
 *   mass stays over them.
 * - `skate`, `loose`, `afloat`: a foot the motion shows on the floor does not
 *   skate, and a declared plant is neither loose nor afloat.
 * - `statics`: while a held body's bearing contacts all declare their load, the
 *   load-weighted contact centre lies under the centre of mass within 2 % of
 *   stature (`AutoMovieMotionHumanAuditStatics`).
 * - `range`: every joint stays within its range of motion, within `AutoMovieEngineFilmTolerance.RANGE` (1
 *   degree, the least turn a camera shows on a limb).
 * - `unloaded`: a foot no plant holds dorsiflexes no further than an ankle
 *   bearing no weight does (`AutoMovieEngineAnkleDorsiflexion.unloaded`),
 *   within `AutoMovieEngineFilmTolerance.RANGE`.
 * - `turn`: no bone snaps by more than 5 degrees, the turn left once an interval
 *   is halved until a smooth turn is gone
 *   (`AutoMovieMotionHumanAuditSpin.SNAP`).
 * - `partner`: two people do not pass more than 10 mm into each other.
 *
 * A performer who swims or climbs a ladder is not carried by the floor, so the
 * floor, plant and balance bounds are left unread for that performer. Each
 * reading is in its bound's own unit: metres, except metres per second for
 * `speed`, `skate` and `loose`, degrees for `range`, `unloaded` and `turn`, and
 * none for `timing`. Inside a window solved through the engine
 * (`AutoMovieMotionHumanPerformance.simulate`), the parts the solver owns are
 * judged by the solver's contacts instead of their declared plants, its owned
 * feet take no unloaded bound and a body whose root it owns takes no balance
 * judgement (`solvedHumanAuditSpans`); every check of the displayed bones still
 * reads it.
 */
export namespace AutoMovieMotionHumanVerdicts {
  /**
   * Read every bound on a performance, or on one span of its film.
   *
   * A span lets a long film be read in parts, each by its own caller: the
   * bounds are read over the span as a film of its own, starting at its `from`,
   * and every finding is placed at its film second. A bound that reads a step
   * between frames reads it only where both frames lie in the span, so parts
   * that are to cover a film whole overlap by two frames of the grid. The
   * timing faults belong to the schedule, not to a span, and are read whatever
   * the span.
   *
   * @param performance The performance.
   * @param rate Grid samples per second for the bounds read on a grid; 24 when
   *   absent.
   * @param span The film seconds the bounds are read over; the whole film when
   *   absent.
   * @returns The report.
   * @throws {AutoMovieMotionHumanRefusal} When the span does not lie within the
   *   film or ends before it starts.
   */
  export function read(
    performance: IAutoMovieMotionHumanVerdicts.IPerformance,
    rate: number = 24,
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
    const duration: number = end - start;
    function absolute(t: number): number {
      return t === duration ? end : start + t;
    }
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
      const airborne: boolean = isAirborne(segments);
      for (const fault of AutoMovieMotionHumanAuditTiming.faults(spans))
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
        AutoMovieMotionHumanAudit.run(motion, who, person.body, {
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
        for (const unsolved of solvedHumanAuditSpans.unsolved(
          simulations,
          who,
          start,
          end,
        )) {
          const piece: IAutoMovieMotionHumanAuditMotion =
            prepareHumanVerdictsSpan(film, unsolved.start, unsolved.end);
          const contact: IAutoMovieMotionHumanAuditContact.IResult =
            AutoMovieMotionHumanAuditContact.measure(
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
            ["skate", contact.skate, AutoMovieMotionHumanAuditContact.SPEED],
            ["loose", contact.loose, AutoMovieMotionHumanAuditContact.SPEED],
            ["afloat", contact.afloat, HUMAN_FOOT_BEARING],
            [
              "unloaded",
              AutoMovieMotionHumanAuditRange.unloaded(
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
            AutoMovieMotionHumanAuditStatics.measure(
              motion,
              who,
              person.body,
              rate,
            ),
            AutoMovieMotionHumanAuditStatics.SHARE *
              person.body.measure.stature,
          ),
        );
      }
      findings.push(
        ...measured(
          who,
          place,
          "range",
          AutoMovieMotionHumanAuditRange.measure(posed, who, rate).overshoot,
          AutoMovieEngineFilmTolerance.RANGE,
        ),
        ...measured(
          who,
          place,
          "turn",
          AutoMovieMotionHumanAuditSpin.measure(motion, who).turn,
          AutoMovieMotionHumanAuditSpin.SNAP,
        ),
      );
    }
    for (let i: number = 0; i < people.length; i++)
      for (let j: number = i + 1; j < people.length; j++)
        findings.push(
          ...measured(
            `${people[i]!.subject}+${people[j]!.subject}`,
            places[i]!,
            "partner",
            AutoMovieMotionHumanAuditPartner.measure(
              motion,
              people[i]!,
              people[j]!,
              rate,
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

  /** The actions whose body the floor does not carry. */
  export const AIRBORNE: readonly string[] = ["swim", "climbLadder"];

  /**
   * Whether an action of one performer carries a body the floor does not: the
   * performer whose floor, plant and balance bounds `of` leaves unread.
   *
   * @param performance The performance.
   * @param subject The performer.
   * @returns Whether the performer swims or climbs a ladder.
   */
  export function airborne(
    performance: IAutoMovieMotionHumanVerdicts.IPerformance,
    subject: string,
  ): boolean {
    return isAirborne(performance.segments(subject));
  }

  /**
   * One line per finding, for a failed assertion's message.
   *
   * @param report A report.
   * @returns `clean`, or each finding as `subject.act#instance check value over
   *   limit at seconds (where)`.
   */
  export function describe(
    report: IAutoMovieMotionHumanVerdicts.IReport,
  ): string {
    if (report.clean) return "clean";
    return report.findings
      .map((f: IAutoMovieMotionHumanVerdicts.IFinding): string => {
        const place: string =
          f.act === "" ? f.subject : `${f.subject}.${f.act}#${f.instance}`;
        return f.check === "timing"
          ? `${place} timing ${f.where}`
          : `${place} ${f.check} ${f.value.toFixed(4)} over ${f.limit} at ${f.time.toFixed(2)} s (${f.where})`;
      })
      .join("; ");
  }
}

/*
 * The action a finding lies in.
 */
type Place = Pick<IAutoMovieMotionHumanVerdicts.IFinding, "act" | "instance">;

/*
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

/*
 * Whether any action of a chain is one the floor does not carry.
 */
function isAirborne(
  spans: readonly IAutoMovieMotionHumanVerdicts.ISegment[],
): boolean {
  return spans.some((s): boolean =>
    AutoMovieMotionHumanVerdicts.AIRBORNE.includes(s.motion.family ?? s.name),
  );
}

/*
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

/*
 * Whether a params' water names a surface: a height, or a water with one.
 */
function surface(water: IWatered["water"]): boolean {
  return (
    typeof water === "number" ||
    (water !== undefined && water.surface !== undefined)
  );
}

/*
 * An action's params as the water reading sees them.
 */
interface IWatered {
  /*
   * The water, by its surface's world height or as the water itself.
   */
  water?: WaterParam;
}

/*
 * The two shipped ways an action names its water.
 */
type WaterParam = number | Partial<IAutoMovieMotionHumanWater>;

/*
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

/*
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

/*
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
