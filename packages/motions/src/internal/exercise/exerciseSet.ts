import type {
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingNumber,
  IAutoMovieStagingRelation,
} from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { PASSAGE } from "../statement/PASSAGE";
import { approached } from "../statement/approached";
import { stanceOf } from "../whole-body/stanceOf";
import { standsOn } from "../whole-body/standsOn";
import { timed } from "../whole-body/timed";
import { EXERCISE } from "./EXERCISE";
import type { IExerciseCourse } from "./IExerciseCourse";
import type { armsOf } from "./armsOf";

/**
 * The repetitions of an exercise as one cycle, `reps`, and one contact per resting part that
 * excepts each lift declared in the repetitions.
 *
 * Each position follows the preceding one by its own delay. Resting parts stay in one
 * relation with one exclusion for each lift of a pass, which comes `every` pass, leaving
 * its repetition and the interval splitting to the engine.
 */
export function exerciseSet(
  { who, bodies, set: { count, turns }, rests, seconds, numbered = true, arms }: exerciseSet.IProps,
): exerciseSet.ICycle {
  const [body, ...weights] = bodies;
  const standing = standsOn(who);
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
  const terms: readonly IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>[] = all.map(
    ({ seconds }) => ({ value: seconds }),
  );
  const period: IAutoMovieNumberSum<IAutoMovieStagingNumber> = { type: "sum", terms };
  const lastIdOf = (turn: number): string =>
    `${turns[turn]!.positions.at(-1)!.name}${turn + 1}x`;
  /** A contact or a balance names the same instant as the position it accompanies. */
  const moment = (
    turn: number,
    name: AutoMovieMotionPassage.ICourse.IMoment | null,
  ): IAutoMovieInstantReference => {
    if (name === "begin") return turn === 0 ? PASSAGE.edge("pass", "begin") : PASSAGE.at(lastIdOf(turn - 1));
    if (name === null || name === "end") return PASSAGE.at(lastIdOf(turn));
    return typeof name === "string" ? PASSAGE.at(`${name}${turn + 1}x`) : name;
  };
  const touched = (
    { from, to, sets, ...join }: IContact,
    turn: number,
  ): AutoMovieMotionReach.IRepeat.ITouch => ({
    ...join,
    from: moment(turn, from),
    to: moment(turn, to),
    sets: null,
    ...(sets === null ? {} : { comes: moment(turn, sets) }),
  });
  /** A beat of the first turn of the first pass, at which a resting part is laid. */
  const first = (name: string): IAutoMovieInstantReference => {
    if (name === "begin") return EXERCISE.at("reps/begin");
    const id: string = name === "end" ? lastIdOf(0) : `${name}1x`;
    return numbered ? EXERCISE.at(`reps/way/${id}0`) : { ...EXERCISE.at(`reps/way/${id}`), pass: 0 };
  };
  /** A beat of a turn as an exclusion names it that comes in every pass of `reps`. */
  const everyPass = (turn: number, name: string): IAutoMovieInstantReference => {
    const position = (id: string) => EXERCISE.at(`reps/way/${id}`);
    // A pass begins where the last position of the pass before it is reached.
    if (name === "begin")
      return turn === 0
        ? { ...position(lastIdOf(turns.length - 1)), later: -1 }
        : position(lastIdOf(turn - 1));
    return position(name === "end" ? lastIdOf(turn) : `${name}${turn + 1}x`);
  };
  const passes: string = EXERCISE.edge("reps/way/pass", "begin").statement;

  const lifts = new Map<string, { turn: number; lift: IExerciseCourse.ILift }[]>();
  if (rests.length)
    for (const [turn, repetition] of turns.entries())
      for (const lift of repetition.lifts ?? []) {
        const { part } = lift;
        const list = lifts.get(part);
        if (list) list.push({ turn, lift });
        else lifts.set(part, [{ turn, lift }]);
      }
  const beside: readonly IContact[] = rests.map(({ part, since, sets, on, lay }): IContact => {
    const perPass = lifts.get(part);
    const contact = on({ from: since, to: null, sets }, lay === undefined ? undefined : first(lay));
    if (!perPass) return contact;
    const except: readonly IAutoMovieStagingRelation.IExclusion[] = perPass.map((
      { turn, lift },
    ): IAutoMovieStagingRelation.IExclusion => ({
      type: "interval",
      every: passes,
      from: everyPass(turn, lift.leaves),
      to: everyPass(turn, lift.comes),
      ...(lift.sets === undefined ? {} : { begin: approached(undefined, everyPass(turn, lift.sets)) }),
    }));
    return { ...contact, except };
  });
  return {
    count, period: { least: period, most: period },
    positions: all.map(({ position, id, seconds: delay }, index) => {
      const stance = stanceOf(who, position, weights, standing);
      const { ends, bends } = arms[index]!;
      // End exactly at the cycle edge. All other positions have one declared delay.
      const share: IAutoMovieInstantReference = index === last ? PASSAGE.edge("pass", "end")
        : index === 0 ? { ...PASSAGE.edge("pass", "begin"), offset: delay }
        : PASSAGE.at(all[index - 1]!.id, delay);
      return { ...stance, name: id, share, ends, bends: [...stance.bends, ...bends] };
    }),
    contacts: turns.flatMap(({ contacts = [] }, turn) => contacts.map((contact) => touched(contact, turn))),
    balanced: turns.flatMap(({ balanced = [] }, turn) => balanced.map((
      { from, to },
    ) => ({ bodies: [body, ...weights], from: moment(turn, from), to: moment(turn, to) }))),
    beside,
    // A single pass also names the overrides that can address one turn.
    moments: !numbered && count !== 1 ? [] : Array.from({ length: count }, (_, pass) => all.map((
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
    readonly numbered?: boolean;
    readonly rests: readonly IExerciseCourse.IRest[];

    readonly seconds: timed.ISeconds<IAutoMovieStagingNumber> | undefined;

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
  readonly seconds: IAutoMovieStagingNumber;

  /** Its id in the pass, which no public name of a position is. */
  readonly id: string;
}
