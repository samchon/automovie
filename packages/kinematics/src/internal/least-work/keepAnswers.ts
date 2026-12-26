import type { IAutoMovieMotionInterval, IAutoMovieResolvedMass, IAutoMovieResolvedStatement } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { sameContent } from "../frame-reading/sameContent";
import { tracksAlike } from "../frame-reading/tracksAlike";
import type { IBodyChanges } from "./IBodyChanges";
import type { IFindings } from "./IFindings";
import type { ILookLikeness } from "./ILookLikeness";
import type { IPartFaults } from "./IPartFaults";
import type { IRequirement } from "./IRequirement";
import type { KeptPart } from "./KeptPart";
import { changesOfReads } from "./changesOfReads";
import { compareLooks } from "./compareLooks";
import { curveChanges } from "./curveChanges";
import { cutAnswer } from "./cutAnswer";
import { findChanges } from "./findChanges";
import { prepareWantedPlaces } from "./prepareWantedPlaces";

/**
 * Prepare to give the answers of the last look that still stand.
 *
 * An answer is found again by the name of what it answers. That has to say the same and, for a statement,
 * to be asked over the same seconds. It stands as a whole where nothing that it reads moves otherwise than
 * before, a change that only touches its time included. Otherwise it stands in each part between two
 * knots within which nothing changed. A part reads both of its ends from the inside, so a change that ends
 * where it begins counts only where the body has no piece on that inner side. A state that every second of
 * the answer reads, such as that from which a value is kept, takes all parts with it. Nothing stands
 * behind the first second at which a moment or a phase is another one.
 *
 * @returns Gives what stands of the answer with a name in one of the two lists. On a first look it is nothing.
 */
export function keepAnswers(
  props: AutoMovieKinematicsBaseChecking.IProps,
): (
  list: Exclude<keyof IAnswers, "clearances">,
  name: string,
  read: IRead,
) => IStanding {
  const { staging, pieces, masses, last } = props;
  if (last === null) return () => NOTHING;
  const likeness: ILookLikeness = compareLooks(props, last);
  const changes: readonly IBodyChanges[] = findChanges(
    last.pieces,
    pieces,
    staging.bodies.length,
    likeness.says,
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
  const byName: Map<string, ReadonlyMap<string, IFindings>> = new Map();
  const answerOf = (list: "requirements" | "supports", name: string): IFindings | undefined => {
    let named: ReadonlyMap<string, IFindings> | undefined = byName.get(list);
    if (named === undefined) {
      named = new Map(last.checked.answers[list].flatMap((one) => (one.asked === undefined ? [] : [[one.asked.name, one]])));
      byName.set(list, named);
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
  const wantedChanges = (number: number, target: number): readonly IAutoMovieMotionInterval[] | null => {
    wantedOf ??= [prepareWantedPlaces({ staging, wanted: last.wanted }), prepareWantedPlaces(props)];
    const [was, is]: readonly (IWanted | null)[] = wantedOf.map((placeOf) => placeOf(number, target));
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
    if (flies === true && !(flown ??= sameContent(flights(last.masses), flights(masses)))) return false;
    // What a simulation moves may change its speed at once.
    if (struck !== undefined && last.loose !== props.loose && reads.some(({ root, body }): boolean =>
      root && !sameContent(loosePhases(last.loose, body), loosePhases(props.loose, body)))) return false;
    if (list === "supports") {
      simulated ??= sameContent(last.loose ?? [], props.loose ?? []);
      return simulated;
    }
    return statement < 0 || (
      likeness.says(statement) && likeness.times(statement) &&
      interval.start === asked.start && interval.end === asked.end && sameContent(anchors, held) &&
      tracksAlike(staging.statements[statement]!.frames, last.tracks ?? [], props.tracks ?? [])
    );
  };
  return (list, name, read) => {
    const { statement, reads, interval, anchors, target, struck = [] } = read;
    const known: IFindings | undefined = answerOf(list, name);
    if (known?.asked === undefined || !saysSame(list, read, known.asked) || !reads.every(({ body }): boolean => likeness.body(body)))
      return NOTHING;
    const moved: ReturnType<typeof changesOfReads> = changesOfReads(changes, reads);
    const strays = (time: IAutoMovieMotionInterval): boolean =>
      moved.some(({ intervals }): boolean => intervals.some((one): boolean => touches(one, time)));
    // A blow on what hangs together with a body changes nothing that is read of its curves.
    const until: number = likeness.until([...reads.map(({ body }): number => body), ...struck]);
    if (anchors.some((one): boolean => one.end > until || strays(one))) return NOTHING;
    const wished: readonly IAutoMovieMotionInterval[] | null = target === undefined ? [] : wantedChanges(statement, target);
    if (wished === null) return NOTHING;
    /** Whether nothing changes within a time whose ends are both read from the inside. */
    const standsWithin = (time: IAutoMovieMotionInterval): boolean =>
      moved.every(({ body, intervals }): boolean => intervals.every((one): boolean =>
        !touches(one, time) || (one.start < one.end && (one.start === time.end || one.end === time.start) && covers(body, time))));
    const rule: IAutoMovieResolvedStatement["statement"] | null = statement < 0 ? null : staging.statements[statement]!.statement;
    const window: IAutoMovieMotionInterval = clip(interval, props.interval);
    const looked: IAutoMovieMotionInterval = clip(known.asked.interval, last.interval);
    // A hold of frames reads its start from the right and its end from the left. Touch speeds are
    // among the anchors, while a rolled way and one second alone have other reads.
    const inside: boolean = rule?.type === "relation" && rule.meet === "frames" && interval.start < interval.end &&
      window.start === interval.start && window.end === interval.end;
    const stands: boolean = wished.length === 0 && window.end <= until &&
      looked.start === window.start && looked.end >= window.end &&
      !likeness.cuts.some((second): boolean => window.start < second && second < window.end) &&
      (inside ? standsWithin(interval) : !strays(interval));
    const parts: readonly IPartFaults[] = known.parts ?? [];
    let next: number = 0;
    return {
      whole: stands ? cutAnswer(known, looked.end, window.end) : null,
      contacts: known.contacts ?? null,
      part: (time) => {
        while (next < parts.length && parts[next]!.start < time.start) ++next;
        const before: IPartFaults | undefined = parts[next];
        // One second alone is read from a side that the movement around it chooses.
        if (before === undefined || time.start === time.end || before.start !== time.start || before.end !== time.end)
          return null;
        return time.end <= until && !wished.some((one): boolean => touches(one, time)) && standsWithin(time) ? before : null;
      },
    };
  };
}

/** The phases in which a simulation moves a body. */
function loosePhases(loose: AutoMovieKinematicsBaseChecking.IProps["loose"], body: number): readonly number[] {
  return (loose ?? []).flatMap(({ bodies, phase }) => bodies.includes(body) ? [phase] : []);
}

const NOTHING: IStanding = { whole: null, contacts: null, part: () => null };

function touches(one: IAutoMovieMotionInterval, time: IAutoMovieMotionInterval): boolean {
  return one.start <= time.end && one.end >= time.start;
}

function clip(time: IAutoMovieMotionInterval, looked: IAutoMovieMotionInterval): IAutoMovieMotionInterval {
  return { start: Math.max(time.start, looked.start), end: Math.min(time.end, looked.end) };
}

type IAnswers = AutoMovieKinematicsBaseChecking.IAnswers;

type IWanted = AutoMovieKinematicsBaseChecking.IWanted;

/** What a requirement reads of what is handed to a look. */
type IRead = Pick<IRequirement, "statement" | "reads" | "interval" | "anchors" | "target" | "flights" | "struck">;

/** What stands of an answer. */
interface IStanding {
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
