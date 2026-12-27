import type {
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
} from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { stanceOf } from "../whole-body/stanceOf";
import type { standsOn } from "../whole-body/standsOn";
import { timed } from "../whole-body/timed";
import { EXERCISE } from "./EXERCISE";
import type { IExerciseCourse } from "./IExerciseCourse";
import { SET_END } from "./SET_END";
import type { armsOf } from "./armsOf";

/**
 * The repetitions of an exercise as one cycle, `reps`, and what bears the body before and after it.
 *
 * Each position lies at the seconds up to it out of those of the pass. What bears the body over the
 * border of two passes is one contact that lasts into the next one, unless it comes or goes there.
 */
export function exerciseSet(
  { who, bodies, set: { count, turns }, rests, begins, seconds, arms }: exerciseSet.IProps,
): exerciseSet.ICycle {
  const [body, ...weights] = bodies;
  const all: readonly IStep[] = turns.flatMap(({ positions }, turn) => {
    // The plain name times a beat in every repetition. A numbered one times a single beat, which only
    // a pass that comes once has.
    const own = timed(
      timed(positions, seconds).map(({ name, as = (n) => `${name}${n}`, arrives }) => ({ name: as(turn + 1), arrives })),
      count === 1 ? seconds : undefined,
    );
    return positions.map(
      (position, index): IStep => ({
        position,
        turn,
        seconds: own[index]!.arrives,
        id: `${position.name}${turn + 1}x`,
      }),
    );
  });
  const last: number = all.length - 1;
  const terms: readonly IAutoMovieNumberSum.ITerm[] = all.map(
    ({ seconds }) => ({ value: seconds }),
  );
  const period: IAutoMovieNumberSum = { type: "sum", terms };
  const boundaries: number[] = [0];
  const names = turns.map(({ positions }) => {
    const first: Map<string, number> = new Map();
    const start: number = boundaries.at(-1)!;
    for (const [index, { name }] of positions.entries())
      if (!first.has(name)) first.set(name, start + index);
    boundaries.push(start + positions.length);
    return first;
  });
  /** Index of the position with a name in a turn, and of its last one without a name. -1 is the begin of the pass. */
  const indexOf = (
    turn: number,
    name: AutoMovieMotionPassage.ICourse.IMoment | null,
  ): number => name === "begin"
    ? boundaries[turn]! - 1
    : name === null || name === "end"
      ? boundaries[turn + 1]! - 1
      : ((typeof name === "string" ? names[turn]!.get(name) : undefined) ?? -1);
  const sums: Map<number, IAutoMovieNumberSum> = new Map([[last, period]]);
  /** Seconds of the pass up to a position, and those of a whole pass more. */
  const until = (
    index: number,
    wraps: boolean = false,
  ): number | IAutoMovieNumberSum => {
    const end: number = wraps ? terms.length + index : index;
    if (end < 0) return 0;
    const known = sums.get(end);
    if (known !== undefined) return known;
    // Keep the addition order even over a pass boundary. Repeated names share the same written time.
    const prefix = terms.slice(0, index + 1);
    const value: IAutoMovieNumberSum = {
      type: "sum",
      terms: wraps ? terms.concat(prefix) : prefix,
    };
    sums.set(end, value);
    return value;
  };
  const touched = (
    { from: _from, to: _to, sets: _sets, ...join }: IContact,
    { from, to, wraps, comes }: ISpan,
  ): AutoMovieMotionReach.IRepeat.ITouch =>
    ({
      ...join,
      from: until(from),
      to: until(to, wraps),
      of: period,
      sets: null,
      ...(comes === undefined ? {} : { comes: until(comes) }),
    });

  const borne = rests.map((
    { part, since, sets, on },
  ): Pick<exerciseSet.ICycle, "contacts" | "beside"> => {
    const lifts = turns.flatMap((repetition, turn) => (repetition.lifts ?? []).filter((
      lift,
    ) => lift.part === part).map((
      lift,
    ): ISpan => ({
      from: indexOf(turn, lift.leaves), to: indexOf(turn, lift.comes), ...(lift.sets === undefined ? {} : { comes: indexOf(turn, lift.sets) }),
    })));
    const [first, final] = [lifts[0], lifts.at(-1)];
    if (first === undefined || final === undefined)
      return { contacts: [], beside: [on({ from: since, to: null, sets })] };
    const wraps: boolean = first.from >= 0 && final.to < last;
    const bears: readonly ISpan[] = [
      ...(wraps ? [] : [{ from: -1, to: first.from }]),
      ...lifts.map((lift, index): ISpan => ({
        from: lift.to, ...(index < lifts.length - 1 ? { to: lifts[index + 1]!.from } : wraps ? { to: first.from, wraps } : { to: last }), ...(lift.comes === undefined ? {} : { comes: lift.comes }),
      })),
    ].filter(({ from, to, wraps: isLong }) => isLong === true || from !== to);
    // What leaves as soon as it is down lies where the first repetition lays it.
    const lay: IAutoMovieInstantReference | undefined = !wraps && since === begins ? EXERCISE.at(`reps/way/${all[first.to]!.id}0`) : undefined;
    return {
      contacts: bears.map((span) => touched(on({ from: "begin", to: null, sets: null }, lay), span)),
      beside: [on({ from: since, to: wraps ? EXERCISE.at(`reps/way/${all[first.from]!.id}0`) : begins, sets }, lay), on({ from: SET_END, to: null, sets: null }, lay)],
    };
  });
  return {
    count, period: { least: period, most: period },
    positions: all.map(({ position, id }, index) => {
      const stance = stanceOf(who, position, weights);
      const { ends, bends } = arms[index]!;
      return { ...stance, name: id, share: until(index), of: period, ends, bends: [...stance.bends, ...bends] };
    }),
    contacts: [
      ...borne.flatMap(({ contacts }) => contacts),
      ...turns.flatMap(({ contacts = [] }, turn) => contacts.map((contact) => touched(contact, {
        from: indexOf(turn, contact.from), to: indexOf(turn, contact.to), ...(contact.sets === null ? {} : { comes: indexOf(turn, contact.sets) }),
      }))),
    ],
    balanced: turns.flatMap(({ balanced = [] }, turn) => balanced.map((
      { from, to },
    ) => ({ bodies: [body, ...weights], from: until(indexOf(turn, from)), to: until(indexOf(turn, to)), of: period }))),
    beside: borne.flatMap(({ beside }) => beside),
    moments: Array.from({ length: count }, (_, pass) => all.map((
      { position: { name, as = (n) => `${name}${n}` }, turn, id },
    ) => [as(pass * turns.length + turn + 1), `reps/way/${id}${pass}`] as const)).flat(),
  };
}
export namespace exerciseSet {
  /** The repetitions, and who does them. */
  export interface IProps {
    readonly who: standsOn.IStanding;

    /** The body and what its hands hold. */
    readonly bodies: readonly [string, ...string[]];

    readonly set: IExerciseCourse.ISet;
    readonly rests: readonly IExerciseCourse.IRest[];

    /** The last beat of the way in, with which the first repetition begins. */
    readonly begins: string;

    readonly seconds: timed.ISeconds | undefined;

    /** What both hands do at each position of a pass. */
    readonly arms: readonly armsOf.IArms[];
  }

  /** What the cycle states, and what stands beside it. */
  export interface ICycle
    extends
      Pick<AutoMovieMotionPassage.IRepeat, "count" | "period">,
      Pick<AutoMovieMotionPassage.IRepeat.IPart, "positions" | "contacts"> {
    readonly balanced: readonly AutoMovieMotionPassage.IRepeat.IBalance[];

    /** What bears the body before the first and after the last lift, or all the time, as contacts of the way in. */
    readonly beside: readonly IContact[];

    /** The name of each position of each repetition, and the path of its moment. */
    readonly moments: readonly (readonly [name: string, path: string])[];
  }
}

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** One position of the pass. */
interface IStep {
  readonly position: IExerciseCourse.IRepeated;
  readonly turn: number;
  readonly seconds: number;

  /** Its id in the pass, which no public name of a position is. */
  readonly id: string;
}

/** From one position of the pass to another one, or to that of the next pass. */
interface ISpan {
  readonly from: number;
  readonly to: number;
  readonly wraps?: boolean;

  /** Position from which the end sets out. */
  readonly comes?: number;
}
