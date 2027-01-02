import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { prepareTrackComparison } from "../frame-reading/prepareTrackComparison";
import { groupPieces } from "../piece-joining/groupPieces";
import { sameInput } from "../span-recalling/sameInput";
import type { IBodyChanges } from "./IBodyChanges";
import type { IFindings } from "./IFindings";
import type { ILookLikeness } from "./ILookLikeness";
import type { IPartFaults } from "./IPartFaults";
import type { IRequirement } from "./IRequirement";
import type { KeptPart } from "./KeptPart";
import { balancedLook } from "./balancedLook";
import { changedCheckClock } from "./changedCheckClock";
import { changesOfReads } from "./changesOfReads";
import { compareLooks } from "./compareLooks";
import { curveChanges } from "./curveChanges";
import { cutAnswer } from "./cutAnswer";
import { findChanges } from "./findChanges";
import { looseCuts } from "./looseCuts";
import { prepareWantedPlaces } from "./prepareWantedPlaces";
import { readsMass } from "./readsMass";

// Only the lookup result is shared. Each requirement still produces its own answer.
const NO_PRIOR: IStanding = Object.freeze({ whole: null, sources: Object.freeze([]) });

/**
 * Prepare to give the answers of earlier looks that still stand.
 *
 * The looks of another play are asked before the last one of this play.
 *
 * A balance is read on from the loads that were found for the seconds before, so what it kept decides its last
 * bits. Of another play it therefore stands only as a whole, and only where both plays went into it with one
 * answer.
 *
 * @returns Gives what stands of the answer with a name in one of the two lists. On a first look it is nothing.
 */
export function keepAnswers(
  props: AutoMovieKinematicsBaseChecking.IProps,
  wanted?: ReturnType<typeof prepareWantedPlaces>,
): (
  list: Exclude<keyof IAnswers, "clearances">,
  name: string,
  read: IRead,
) => IStanding {
  const { last, beside = [] } = props;
  if (last === null && beside.length === 0) return () => NO_PRIOR;
  // A look that left the balance out answers everything else, and an earlier one the balance.
  const balanced: ILast | null = balancedLook(last);
  const looks: Readonly<Record<Exclude<keyof IAnswers, "clearances">, readonly ILast[]>> = {
    requirements: [...beside, ...(last === null ? [] : [last])],
    supports: [...beside, ...(balanced === null ? [] : [balanced])],
  };
  const keeps = new Map<ILast, ReturnType<typeof keepFrom>>();
  const balances: Map<IAnswers, ReadonlyMap<string, IFindings>> = new Map();
  const balanceOf = (
    answers: IAnswers | null,
    name: string,
  ): IFindings | undefined => {
    if (answers === null) return undefined;
    let named: ReadonlyMap<string, IFindings> | undefined = balances.get(
      answers,
    );
    if (named === undefined) {
      named = nameAnswers(answers.supports);
      balances.set(answers, named);
    }
    return named.get(name);
  };
  /** Whether another play had the bit-identical answer to a balance before its look that this one has. */
  const isOneBefore = (look: ILast, name: string, previous: string, read: IRead): boolean => {
    if (retainsAll(look, read)) return true;
    const { before } = look;
    if (before === undefined) return false;
    const prev: IFindings | undefined = balanceOf(before, previous);
    const curr: IFindings | undefined = balanceOf(balanced?.checked.answers ?? null, name);
    return prev === curr || (prev !== undefined && curr !== undefined && sameInput(prev, curr));
  };
  return (list, name, read) => {
    const sources: IStood[] = [];
    for (const look of looks[list]) {
      const isOther: boolean = list === "supports" && look !== balanced;
      let keep: ReturnType<typeof keepFrom> | undefined = keeps.get(look);
      if (keep === undefined) keeps.set(look, keep = keepFrom(props, look, isOneBefore, wanted));
      const found: IStood | null = keep(list, name, read);
      if (found === null) continue;
      if (found.whole !== null) return { whole: found.whole, sources: [] };
      if (!isOther) sources.push(found);
    }
    return { whole: null, sources };
  };
}

/**
 * Prepare to give the answers of one earlier look that still stand.
 *
 * An answer is found again by the name of what it answers. That has to say the same and, for a statement,
 * to be asked over the same seconds. It stands as a whole where nothing that it reads moves otherwise than
 * before, a change that only touches its time included. Otherwise it stands in each part between two
 * knots within which nothing changed. A part reads both of its ends from the inside, so a change that ends
 * where it begins counts only where the body has no piece on that inner side. A state that every second of
 * the answer reads, such as that from which a value is kept, takes all parts with it. Nothing stands
 * behind the first second at which a moment or a phase is another one.
 *
 * @returns Gives what stands of the answer with a name in one of the two lists, or `null` where nothing does.
 */
function keepFrom(
  props: AutoMovieKinematicsBaseChecking.IProps,
  last: ILast,
  isOneBefore: (look: ILast, name: string, previous: string, read: IRead) => boolean,
  wanted?: ReturnType<typeof prepareWantedPlaces>,
): (
  list: Exclude<keyof IAnswers, "clearances">,
  name: string,
  read: IRead,
) => IStood | null {
  const { staging, pieces, masses } = props;
  // Piece, contact and holder indices belong to one numbering. Do not
  // index the current body table with a piece of a removed body.
  const before = last.staging.bodies;
  if (staging.bodies !== before &&
      (staging.bodies.length !== before.length ||
        staging.bodies.some(({ id }, index) => id !== before[index]!.id)))
    return () => null;
  const likeness: ILookLikeness = compareLooks(props, last);
  const clock = changedCheckClock(last, props);
  const shorten = cutAnswer();
  const alike = prepareTrackComparison(last.tracks ?? [], props.tracks ?? []);
  const changes: readonly IBodyChanges[] = findChanges(
    last.pieces,
    pieces,
    staging.bodies.length,
    likeness.says,
    likeness.oldStatement === undefined
      ? undefined
      : (oldHolder: number, newHolder: number): boolean =>
          oldHolder < 0
            ? newHolder < 0
            : newHolder >= 0 &&
              likeness.oldStatement!(newHolder) === oldHolder &&
              likeness.says(newHolder),
  );
  const flights = (
    all: readonly IAutoMovieResolvedMass[],
  ): readonly unknown[] =>
    all.filter(({ load }): boolean => load === null).map(
      ({ bodies, interval }) => ({ bodies, interval }),
    );
  let flown: boolean | undefined;
  let simulated: boolean | undefined;
  let wantedOf: readonly ReturnType<typeof prepareWantedPlaces>[] | undefined;
  let byBody: IAutoMovieMotionInterval[][] | undefined;
  let cutsByBody: Map<number, readonly number[]> | undefined;
  const bodyCuts = (body: number): readonly number[] => {
    if (cutsByBody === undefined) {
      cutsByBody = new Map();
      if (likeness.cuts.length > 0) {
        const prev = groupPieces(last.pieces);
        const curr = groupPieces(pieces);
        for (const id of new Set([...prev.keys(), ...curr.keys()]))
          cutsByBody.set(id, looseCuts(prev.get(id) ?? [], curr.get(id) ?? []));
      }
    }
    return cutsByBody.get(body) ?? [];
  };
  const byName: Map<string, ReadonlyMap<string, IFindings>> = new Map();
  const answerOf = (
    list: "requirements" | "supports",
    name: string,
    statement: number,
  ): IFindings | undefined => {
    let named: ReadonlyMap<string, IFindings> | undefined = byName.get(list);
    if (named === undefined) {
      named = nameAnswers(last.checked.answers[list]);
      byName.set(list, named);
    }
    if (list === "requirements" && statement >= 0 && likeness.oldStatement !== undefined) {
      const oldIdx: number = likeness.oldStatement(statement);
      if (oldIdx < 0) return undefined;
      if (oldIdx !== statement) {
        const prefix = `${statement}/`;
        if (name.startsWith(prefix))
          return named.get(`${oldIdx}/${name.slice(prefix.length)}`);
      }
    }
    if (list === "supports" && likeness.oldPhase !== undefined) {
      const slash: number = name.indexOf("/");
      if (slash > 0) {
        const phase: number = Number(name.slice(0, slash));
        const oldP: number = likeness.oldPhase(phase);
        if (oldP < 0) return undefined;
        if (oldP !== phase) return named.get(`${oldP}${name.slice(slash)}`);
      }
    }
    return named.get(name);
  };
  /** Whether a body has a piece on the inner side of both ends of a time. */
  const covers = (body: number, time: IAutoMovieMotionInterval): boolean => {
    if (byBody === undefined) {
      byBody = staging.bodies.map(() => []);
      for (const one of pieces) byBody[one.body]!.push(one.interval);
    }
    // Match poseBody's last covering piece on the right and first on the left.
    let first: IAutoMovieMotionInterval | undefined;
    let final: IAutoMovieMotionInterval | undefined;
    for (const part of byBody[body]!) {
      if (part.start <= time.start && time.start <= part.end) first = part;
      if (part.start <= time.end && time.end <= part.end) final ??= part;
    }
    return first !== undefined && first.end > time.start &&
      final !== undefined && final.start < time.end;
  };
  /** The seconds in which a wanted place moves otherwise, or `null` where only one of both looks has it. */
  const wantedChanges = (
    number: number,
    target: number,
  ): readonly IAutoMovieMotionInterval[] | null => {
    // An inherited addition depends on both the ordered offers and the
    // declared frames. Only together do they identify the same lookup.
    if (last.wanted === props.wanted && last.staging.statements === staging.statements) return [];
    const oldNumber: number = likeness.oldStatement ? likeness.oldStatement(number) : number;
    if (oldNumber < 0) return null;
    wantedOf ??=
      [prepareWantedPlaces(last), wanted ?? prepareWantedPlaces(props)];
    const was: IWanted | null = wantedOf[0]!(oldNumber, target);
    const is: IWanted | null = wantedOf[1]!(number, target);
    if (!was || !is) return was === is ? [] : null;
    return [
      ...curveChanges(was.place, is.place, props.interval),
      ...curveChanges(was.attitude, is.attitude, props.interval),
    ];
  };
  /** Whether a statement, or everything that is loose for a balance, is what it was. */
  const saysSame = (
    list: "requirements" | "supports",
    { statement, interval, anchors, flights: flies, struck, reads }: IRead,
    { interval: asked, anchors: held }: NonNullable<IFindings["asked"]>,
  ): boolean => {
    if (!sameInput(anchors, held)) return false;
    if (
      flies === true &&
      !(flown ??=
      sameInput(flights(last.masses), flights(masses)))
    )
      return false;
    // What a simulation moves may change its speed at once.
    if (struck !== undefined && last.loose !== props.loose && reads.some((
      { root, body },
    ): boolean =>
      root && !sameInput(loosePhases(last.loose, body), loosePhases(props.loose, body)))) return false;
    // So may what a blow of this movement reaches.
    if (
      struck !== undefined &&
      last.blows !== props.blows &&
      !sameInput(blowsOn(last.blows, struck), blowsOn(props.blows, struck))
    )
      return false;
    if (list === "supports") {
      simulated ??= sameInput(last.loose ?? [], props.loose ?? []);
      return simulated;
    }
    return statement < 0 || (
      likeness.says(statement) && likeness.times(statement) &&
      Object.is(interval.start, asked.start) && Object.is(interval.end, asked.end) &&
      alike(staging.statements[statement]!.frames)
    );
  };
  return (list, name, read) => {
    const { statement, reads, interval, anchors, target, struck = [] } = read;
    const known: IFindings | undefined = answerOf(list, name, statement);
    if (
      known?.asked === undefined ||
      (list === "supports" && last !== balancedLook(props.last) && !isOneBefore(last, name, known.asked.name, read)) ||
      read.stands?.(last, likeness.oldPhase) === false ||
      !saysSame(list, read, known.asked) ||
      !reads.every((
      { body },
    ): boolean => likeness.body(body))
    )
      return null;
    if (read.elsewhere) {
      const sources = read.elsewhere(last);
      if (sources === null) return null;
      for (const source of sources) {
        const bodies = source.reads.map(({ body }) => body);
        if (!bodies.every(likeness.body) || source.interval.end > likeness.until(bodies)) return null;
        const changed = changesOfReads(changes, source.reads);
        if (changed === null || changed.some(({ intervals }) =>
          intervals.some((one) => touches(one, source.interval)))) return null;
      }
    }
    const moved: ReturnType<typeof changesOfReads> = changesOfReads(
      changes,
      reads,
    );
    if (moved === null) return null;
    const strays = (time: IAutoMovieMotionInterval): boolean =>
      moved.some(({ intervals }): boolean =>
        intervals.some((one): boolean => touches(one, time)),
      );
    // Changing another load's contact on the same fixed floor cannot change
    // a retained load. Still compare the floor's body, curves and anchors.
    const retained = list === "supports" && retainsAll(last, read);
    const affected: number[] = [...struck];
    for (const { body } of reads)
      if (!retained || !staging.bodies[body]!.fixed) affected.push(body);
    const until: number = likeness.until(affected);
    if (anchors.some((one): boolean => one.end > until || strays(one)))
      return null;
    const wished: readonly IAutoMovieMotionInterval[] | null = target === undefined
      ? []
      : wantedChanges(statement, target);
    if (wished === null) return null;
    /** Whether nothing changes within a time whose ends are both read from the inside. */
    const standsWithin = (time: IAutoMovieMotionInterval): boolean =>
      moved.every(({ body, intervals }): boolean => intervals.every((
        one,
      ): boolean =>
        !touches(one, time) || (one.start < one.end && (one.start === time.end || one.end === time.start) && covers(body, time))));
    const rule: IAutoMovieResolvedStatement["statement"] | null = statement < 0
      ? null
      : staging.statements[statement]!.statement;
    const window: IAutoMovieMotionInterval = clip(interval, props.interval);
    const looked: IAutoMovieMotionInterval = clip(
      known.asked.interval,
      last.interval,
    );
    // A hold of frames, non-offset surfaces, or a phase support reads its start from the right
    // and its end from the left. Touch speeds and contact anchors are checked above, while a
    // rolled way with an edge ramp and one second alone have other reads.
    const inside: boolean = (
      list === "supports" ||
      (rule?.type === "relation" &&
        (rule.meet === "frames" ||
          (rule.meet === "surfaces" && rule.begin?.over === undefined && rule.end?.over === undefined)))
    ) && interval.start < interval.end &&
      window.start === interval.start && window.end === interval.end;
    const parts: readonly IPartFaults[] = known.parts ?? [];
    // A point has its own side and rate allowance. A balance needs its new end,
    // and cutting across a seam may take away the entire piece on its right.
    // In each case keep only complete matching parts for the new reading.
    const canKeepEnd: boolean = Object.is(looked.end, window.end) || (looked.end > window.end &&
      list !== "supports" && window.start < window.end &&
      (read.struck === undefined ||
        !parts.some((part) => part.start < window.end && window.end < part.end)));
    const massFrame = statement >= 0 && staging.statements[statement]!.frames.some(readsMass);
    const usesGlobalCuts: boolean = list === "supports" || massFrame;
    const hasPieceCut: boolean = likeness.cuts.length > 0 && (usesGlobalCuts
      ? likeness.cuts.some((second): boolean => window.start < second && second < window.end)
      : reads.some(({ body }) => bodyCuts(body).some((second): boolean => window.start < second && second < window.end)));
    const stands: boolean = canKeepEnd &&
      !(massFrame && clock.mass(window)) &&
      !(read.readsRates && (clock.allowance(window) ||
        (known.violations.length > 0 && clock.joins(window)))) &&
      wished.length === 0 && window.end <= until &&
      Object.is(looked.start, window.start) &&
      !hasPieceCut &&
      (inside ? standsWithin(interval) : !strays(interval));
    // A rig limit can keep every part in the played window even when its
    // full lifetime changes. The next look must see the current request.
    const kept = stands
      ? relocateContacts(shorten(known, looked.end, window.end), likeness.currentStatement)
      : null;
    const asked = known.asked.interval;
    const remapped =
      kept !== null &&
      statement >= 0 &&
      likeness.oldStatement !== undefined &&
      likeness.oldStatement(statement) !== statement
        ? {
            ...kept,
            violations: kept.violations.map((v) =>
              v.statement === likeness.oldStatement!(statement)
                ? { ...v, statement }
                : v,
            ),
            asked: { name, interval, anchors },
          }
        : kept;
    const whole =
      remapped &&
      (remapped.asked?.name !== name ||
        !Object.is(interval.start, asked.start) ||
        !Object.is(interval.end, asked.end))
        ? { ...remapped, asked: { name, interval, anchors } }
        : remapped;
    let next: number = 0;
    return {
      whole,
      contacts: whole ? null : relocateContacts(known, likeness.currentStatement)?.contacts ?? null,
      part: (time) => {
        while (next < parts.length && parts[next]!.start < time.start) ++next;
        const before: IPartFaults | undefined = parts[next];
        // One second alone is read from a side that the movement around it chooses.
        if (
          before === undefined || time.start === time.end ||
          !Object.is(before.start, time.start) || !Object.is(before.end, time.end)
        )
          return null;
        if (read.readsRates && clock.allowance(time)) return null;
        return time.end <= until && !wished.some((one): boolean => touches(one, time)) && standsWithin(time) ? before : null;
      },
    };
  };
}

/** All bodies contributing to this answer kept their finished movement. */
function retainsAll({ keptBodies }: ILast, { reads }: IRead): boolean {
  return keptBodies !== undefined && reads.length > 0 &&
    reads.every(({ body }) => keptBodies.has(body));
}

/** A later look compares the saved contacts in the numbering of this look. */
function relocateContacts(
  answer: IFindings | null,
  current: ILookLikeness["currentStatement"],
): IFindings | null {
  if (!current || !answer?.contacts?.length) return answer;
  const contacts: NonNullable<IFindings["contacts"]>[number][] = [];
  for (const contact of answer.contacts) {
    const { at, moves } = contact;
    const relation: number = current(at.relation);
    const holder: number = moves && moves.holder >= 0 ? current(moves.holder) : -1;
    if (relation < 0 || (moves && moves.holder >= 0 && holder < 0)) return null;
    contacts.push({
      ...contact,
      at: relation === at.relation ? at : { ...at, relation },
      moves: moves && moves.holder !== holder ? { ...moves, holder } : moves,
    });
  }
  return { ...answer, contacts };
}

function nameAnswers(
  answers: readonly IFindings[],
): ReadonlyMap<string, IFindings> {
  return new Map(
    answers.flatMap((one) => (one.asked === undefined
      ? []
      : [[one.asked.name, one]])),
  );
}

/** The phases in which a simulation moves a body. */
function loosePhases(
  loose: AutoMovieKinematicsBaseChecking.IProps["loose"],
  body: number,
): readonly number[] {
  return (loose ?? []).flatMap(({ bodies, phase }) =>
    bodies.includes(body) ? [phase] : [],
  );
}

/** The blows that strike one of some bodies. */
function blowsOn(
  blows: AutoMovieKinematicsBaseChecking.IProps["blows"],
  bodies: readonly number[],
): readonly unknown[] {
  return (blows ?? []).filter((one) =>
    one.bodies.some((body) => bodies.includes(body)),
  );
}

function touches(
  one: IAutoMovieMotionInterval,
  time: IAutoMovieMotionInterval,
): boolean {
  return one.start <= time.end && one.end >= time.start;
}

function clip(
  time: IAutoMovieMotionInterval,
  looked: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval {
  return {
    start: Math.max(time.start, looked.start),
    end: Math.min(time.end, looked.end),
  };
}

type IAnswers = AutoMovieKinematicsBaseChecking.IAnswers;

type ILast = AutoMovieKinematicsBaseChecking.ILast;

type IWanted = AutoMovieKinematicsBaseChecking.IWanted;

/** What a requirement reads of what is handed to a look. */
interface IRead extends Pick<
  IRequirement,
  "statement" | "reads" | "interval" | "anchors" | "target" | "flights" | "struck" | "readsRates"
> {
  /** Whether what it reads beside the movement and the statements was the same at an earlier look. Absent, it reads nothing else. */
  readonly stands?: (last: ILast, oldPhase: ILookLikeness["oldPhase"]) => boolean;

  /** Sources read on another clock, or null when the clock itself changed. */
  readonly elsewhere?: (last: ILast) => readonly Pick<IRequirement, "interval" | "reads">[] | null;
}

/** What stands of an answer in all earlier looks. */
interface IStanding extends Pick<IStood, "whole"> {
  /** The looks in which only parts of it can stand, in the order in which they are asked. */
  readonly sources: readonly Omit<IStood, "whole">[];
}

/** What stands of an answer in one earlier look. */
interface IStood {
  /**
   * All of it, or `null` where a part has to be tested, and where an answer with a miss reaches behind
   * the end of a look that ends earlier.
   */
  readonly whole: IFindings | null;

  /** What bore the bodies whose balance it tells, or `null`. */
  readonly contacts: NonNullable<IFindings["contacts"]> | null;

  /** Gives it over a part. */
  readonly part: KeptPart;
}
