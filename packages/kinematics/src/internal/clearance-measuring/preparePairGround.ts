import { AutoMovieGeometrySortedSearchOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { existenceEdges } from "../motion-measuring/existenceEdges";
import { leadCuts } from "../motion-measuring/leadCuts";
import type { IMadeRig } from "../rig-making/IMadeRig";
import { isStill } from "../staged-motion/isStill";
import type { IPairLaw } from "../staging-reporting/IPairLaw";
import type { IPairMeeting } from "../staging-reporting/IPairMeeting";
import type { IPairRules } from "../staging-reporting/IPairRules";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import type { ITouch } from "../staging-reporting/ITouch";
import { drawnLinks } from "../staging-reporting/drawnLinks";
import { findMeetings } from "../staging-reporting/findMeetings";
import { groupBodies } from "../staging-reporting/groupBodies";
import { pairLaw } from "../staging-reporting/pairLaw";
import { prepareShapes } from "../staging-reporting/prepareShapes";
import { prepareTouches } from "../staging-reporting/prepareTouches";
import { splitSolids } from "../staging-reporting/splitSolids";
import type { IPairGround } from "./IPairGround";
import type { IPairTable } from "./IPairTable";
import { indexMeetings } from "./indexMeetings";
import { pairLinks } from "./pairLinks";

/**
 * Prepare what the pairs of every movement of one staging at its seconds have in common.
 *
 * The staging and its seconds say which solids are told apart, which meetings hold and what a relation
 * brings together. A movement decides only which goals end in a touch. So the law of a pair is decided
 * once for each set of bodies, meetings and touches, however many times and movements ask for it.
 *
 * @param context Any motion of the staging at its seconds.
 * @param rigs What the rig of each body states between its own solids.
 * @param numbersOf Original statement numbers when the writer needed only the meetings.
 */
export function preparePairGround(
  context: IMeasureContext,
  rigs: readonly (readonly AutoMovieKinematicsClearanceMeasuring.IRule[])[],
  numbersOf?: readonly number[],
): IPairGround {
  const { motion, staging } = context;
  const resolved = findMeetings(context);
  const meetings: readonly IPairMeeting[] = numbersOf === undefined
    ? resolved
    : resolved.map((one) => ({ ...one, statement: numbersOf[one.statement]! }));
  const drawn: ReturnType<typeof drawnLinks> = drawnLinks(staging.bodies);
  const sparse: boolean = staging.staging.clearance === null;
  const hasRules: boolean = sparse && rigs.some(
    (rules: readonly AutoMovieKinematicsClearanceMeasuring.IRule[]): boolean => rules.length > 0,
  );
  const setsByBody: Map<number, (readonly number[])[]> = new Map();
  for (const { a, b } of meetings) {
    for (const part of a.parts) {
      if (part.solids.length === 0) continue;
      let list = setsByBody.get(part.body);
      if (list === undefined) {
        list = [];
        setsByBody.set(part.body, list);
      }
      list.push([...part.solids]);
    }
    for (const part of b.parts) {
      if (part.solids.length === 0) continue;
      let list = setsByBody.get(part.body);
      if (list === undefined) {
        list = [];
        setsByBody.set(part.body, list);
      }
      list.push([...part.solids]);
    }
  }
  const pickups = pickupTimes(context);
  const all: readonly ISolidUnit[] = staging.bodies.flatMap(({ rig }, body) => {
    const sets: readonly (readonly number[])[] = setsByBody.get(body) ?? [];
    const rules: (readonly number[])[] = [];
    for (const { a, b } of rigs[body]!) {
      if (a.solids.length > 0) rules.push(a.solids);
      if (b.solids.length > 0) rules.push(b.solids);
      if (a.solids.length > 0 && b.solids.length > 0) {
        const bSet: ReadonlySet<number> = new Set(b.solids);
        for (const solid of a.solids) {
          if (bSet.has(solid)) rules.push([solid]);
        }
      }
    }
    return splitSolids(body, rig, [...sets, ...rules], pickups && obstacleEnds(rig.rig, pickups.ends));
  });
  // Film can supply the rest set separately, with no environment link in this motion.
  // The moving collider still starts on the right side of the pickup cut.
  const changes = pickups ? [...new Set(pickups.starts.values())].sort((a, b) => a - b) : [];
  const rigRules: readonly (readonly IIndexedRule[])[] = rigs.map((list) =>
    list.map(({ a, b }) => ({
      aLinks: new Set(a.links),
      aSolids: new Set(a.solids),
      bLinks: new Set(b.links),
      bSolids: new Set(b.solids),
    })),
  );
  const numbers: ReadonlyMap<ISolidUnit, number> = new Map(
    all.map((unit, number) => [unit, number]),
  );
  const carries: boolean = meetings.some(({ a, b }) => a.carried || b.carried);
  const cuts: readonly number[] = [...new Set([
    ...changes,
    ...motion.bodies.flatMap(existenceEdges),
    ...meetings.flatMap(({ interval }) => endsOf(interval)),
    // What a body carries belongs to its group, and changes with the relations.
    ...(meetings.length > 0 ? motion.relations.flatMap(({ interval }) => endsOf(interval)) : []),
    // A share may touch zero or one only at a turn. That instant cannot stand for either side.
    ...(carries ? motion.relations.flatMap(({ interval, lead }) =>
      lead < 0 ? [] : leadCuts(motion.curves[lead]!, interval)) : []),
  ])].sort((a, b) => a - b);
  // A share that goes over within a relation changes what is carried between two of these seconds.
  const isSteady: boolean = !carries ||
    motion.relations.every(({ lead }: IAutoMovieStagedRelation): boolean => lead < 0 || isStill(motion.curves[lead]!.coefficients, 1));
  const stages: (IStage | undefined)[] = [];
  const distinct: Map<string, IStage> = new Map();
  const named: Map<ITouch, number> = new Map();
  const listed: Map<IPairTable.IDuring, Map<string, readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[]>> = new Map();
  let first: Int32Array | undefined;

  return {
    all,
    shapes: prepareShapes(),
    meetings,
    cuts,
    touchesOf: prepareTouches(context),
    during: (second, touches, until = second) => {
      const near: readonly ITouch[] =
        touches.length === 0
          ? EMPTY_TOUCHES
          : touches.filter(({ interval }) => holds(interval, second, until));
      const stage: IStage = until > second
        ? stand(second, until)
        : stageAt(second);
      const { known, meetings: active }: IStage = stage;
      const key: string =
        near.length === 0
          ? ""
          : near.map((touch) => `${numberOf(touch)}${placeOf(touch, second, until)}`).join();
      let found: IPairTable.IDuring | undefined = known.get(key);
      if (found === undefined) {
        found = prepare({ staging, rigs, drawn, second, until, touches: near, meetings: active }, stage);
        known.set(key, found);
      }
      return found;
    },
    pairsOf: (during, moves) => {
      let known: Map<string, readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[]> | undefined = listed.get(
        during,
      );
      if (known === undefined) {
        known = new Map();
        listed.set(during, known);
      }
      const key: string = moves.map((one): string => (one ? "1" : "0")).join("");
      let pairs: readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] | undefined = known.get(
        key,
      );
      if (pairs === undefined) {
        first ??= firstLinks();
        pairs = pairLinks(during, moves, first);
        known.set(key, pairs);
      }
      return pairs;
    },
  };

  /** Number of the first link of each body among all links. */
  function firstLinks(): Int32Array {
    let count: number = 0;
    return Int32Array.from(staging.bodies, ({ rig }): number => {
      const own: number = count;
      count += rig.links.length;
      return own;
    });
  }

  function numberOf(touch: ITouch): number {
    const known: number | undefined = named.get(touch);
    if (known !== undefined) return known;
    named.set(touch, named.size);
    return named.size - 1;
  }

  /** At a cut both sides count, so determine membership at the cut itself. */
  function stageAt(second: number): IStage {
    const at: number = AutoMovieGeometrySortedSearchOperations.searchSorted(
      cuts,
      second,
      "left",
    );
    if (!isSteady || cuts[at] === second) return stand(second);
    const known: IStage | undefined = stages[at];
    if (known !== undefined) return known;
    const stage: IStage = stand(second);
    stages[at] = stage;
    return stage;
  }

  function stand(second: number, until: number = second): IStage {
    const present: readonly number[] = [...motion.bodies.keys()].filter(
      (body) => (!pickups || (pickups.starts.get(body) ?? -Infinity) <= second) &&
        motion.bodies[body]!.exists.some((one) => holds(one, second, until)),
    );
    const active: IPairRules["meetings"] = meetings.filter(({ interval }) => holds(interval, second, until)).map(
      (one) => ({
        ...one,
        bodiesA: groupBodies(context, one.a, second, "right"),
        bodiesB: groupBodies(context, one.b, second, "right"),
      }),
    );
    // A meeting can gain or lose a carried body without a change to the meeting itself.
    const epoch = changes.length
      ? AutoMovieGeometrySortedSearchOperations.searchSorted(changes, second, "right") + "|"
      : "";
    const key: string = epoch + present.join() + active.map((
      { statement, bodiesA, bodiesB },
    ) =>
      `/${statement}:${[...bodiesA].join()}:${[...bodiesB].join()}`).join("");
    const known: IStage | undefined = distinct.get(key);
    if (known !== undefined) return known;
    const presentSet: ReadonlySet<number> = new Set(present);
    const units: readonly ISolidUnit[] = all.filter(({ body, until }) =>
      presentSet.has(body) && (until === undefined || second < until));
    // Touch changes can alter the law of a pair but cannot add a candidate.
    let partners: ((unit: number) => readonly number[]) | undefined;
    const stage: IStage = {
      present,
      units,
      ...(sparse && {
        candidates: (): ((unit: number) => readonly number[]) => {
          partners ??= indexMeetings(units, active, hasRules
            ? (append: (from: number[], to: number[]) => void): void => appendRigPairs(units, rigRules, append)
            : undefined);
          return partners;
        },
      }),
      meetings: active,
      known: new Map(),
    };
    distinct.set(key, stage);
    return stage;
  }

  function prepare(
    rules: IPairRules,
    { present, units, candidates }: IStage,
  ): IPairTable.IDuring {
    const laws: Map<number, IPairLaw | string | null> = new Map();
    return {
      present,
      units,
      ...(candidates && { candidates }),
      lawOf: (a, b) => {
        const one: number | undefined = numbers.get(a);
        const other: number | undefined = numbers.get(b);
        if (one === undefined || other === undefined)
          return decide(rules, a, b);
        const pair: number = one * all.length + other;
        let law: IPairLaw | string | null | undefined = laws.get(pair);
        if (law === undefined) {
          law = decide(rules, a, b);
          laws.set(pair, law);
        }
        return law;
      },
    };
  }

  function decide(
    rules: IPairRules,
    a: ISolidUnit,
    b: ISolidUnit,
  ): IPairLaw | string | null {
    const law: IPairLaw | string | null = pairLaw(rules, a, b);
    if (
      law !== null &&
      typeof law !== "string" &&
      law.statement === -1 &&
      law.type === "solid" &&
      staging.staging.clearance === null &&
      !hasRigRule(rigRules, a, b)
    )
      return a.body === b.body ? null : "clearance";
    return law;
  }
}

const EMPTY_TOUCHES: readonly ITouch[] = [];

interface IIndexedRule {
  readonly aLinks: ReadonlySet<number>;
  readonly aSolids: ReadonlySet<number>;
  readonly bLinks: ReadonlySet<number>;
  readonly bSolids: ReadonlySet<number>;
}

/** What exists and which meetings hold between two cuts, with what was decided there. */
interface IStage
  extends
    Pick<IPairTable.IDuring, "present" | "units" | "candidates">,
    Pick<IPairRules, "meetings"> {
  /** What was prepared for each set of touches. */
  readonly known: Map<string, IPairTable.IDuring>;
}

/** Whether a second lies before, in or behind the touch itself. Its law reads nothing else of the time. */
function placeOf({ core }: ITouch, second: number, until: number): string {
  if (second < core.start) return "b";
  return until > core.end ? "a" : "c";
}

function pickupTimes({ staging, schedule }: IMeasureContext) {
  let times: { starts: Map<number, number>; ends: Map<string, number> } | undefined;
  let declarations: Map<string, typeof staging.staging.bodies[number]> | undefined;
  for (const [index, body] of staging.bodies.entries()) {
    if (!("pickup" in body) || typeof body.pickup !== "number") continue;
    const second = schedule.seconds[body.pickup];
    if (second === undefined || second === Infinity) continue;
    declarations ??= new Map(staging.staging.bodies.map((one) => [one.id, one]));
    const placement = declarations.get(body.id)?.replaces;
    if (!placement) continue;
    const key = JSON.stringify([placement.path, placement.iterations]);
    times ??= { starts: new Map(), ends: new Map() };
    times.starts.set(index, second);
    times.ends.set(key, Math.min(second, times.ends.get(key) ?? Infinity));
  }
  return times;
}

/** Match by occurrence in declaration order, the order used by listSolids. */
function obstacleEnds(rig: IMadeRig, pickups: ReadonlyMap<string, number>): ReadonlyMap<number, number> | undefined {
  if (!rig.obstacles && !rig.linkObstacles) return undefined;
  let ends: Map<number, number> | undefined;
  let base = 0;
  for (const [link, { solids }] of rig.links.entries()) {
    const owners = rig.linkObstacles?.[link] ?? (link === 0 ? rig.obstacles : undefined);
    if (owners) for (const [slot, owner] of owners.entries()) {
      if (!owner) continue;
      const second = pickups.get(JSON.stringify([owner.path, owner.iterations]));
      if (second !== undefined) (ends ??= new Map()).set(base + slot, second);
    }
    base += solids.length;
  }
  return ends;
}

function holds(
  { start, end }: IAutoMovieMotionInterval,
  second: number,
  until: number,
): boolean {
  return start <= second && until <= end;
}

function endsOf({ start, end }: IAutoMovieMotionInterval): readonly number[] {
  return [start, end];
}

/** Units stay in body order after the presence and pickup filters. */
function appendRigPairs(
  units: readonly ISolidUnit[],
  rigs: readonly (readonly IIndexedRule[])[],
  append: (from: number[], to: number[]) => void,
): void {
  let start: number = 0;
  while (start < units.length) {
    const body: number = units[start]!.body;
    let end: number = start + 1;
    while (end < units.length && units[end]!.body === body) ++end;
    for (const rule of rigs[body]!) {
      const first: number[] = [];
      const second: number[] = [];
      for (let i: number = start; i < end; ++i) {
        const unit: ISolidUnit = units[i]!;
        if (covers(rule.aLinks, rule.aSolids, unit)) first.push(i);
        if (covers(rule.bLinks, rule.bSolids, unit)) second.push(i);
      }
      append(first, second);
      append(second, first);
    }
    start = end;
  }
}

function covers(
  links: ReadonlySet<number>,
  solids: ReadonlySet<number>,
  unit: ISolidUnit,
): boolean {
  return links.has(unit.link) || unit.numbers.every((number: number): boolean => solids.has(number));
}

/** Whether a same-body pair has a declared rig relation covering both units. */
function hasRigRule(
  rigs: readonly (readonly IIndexedRule[])[],
  a: ISolidUnit,
  b: ISolidUnit,
): boolean {
  if (a.body !== b.body) return false;
  for (const rule of rigs[a.body]!)
    if (
      (covers(rule.aLinks, rule.aSolids, a) && covers(rule.bLinks, rule.bSolids, b)) ||
      (covers(rule.aLinks, rule.aSolids, b) && covers(rule.bLinks, rule.bSolids, a))
    )
      return true;
  return false;
}
