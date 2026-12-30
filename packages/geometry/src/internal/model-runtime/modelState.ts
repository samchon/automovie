import type {
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import { prepareRepeatCoupling } from "../articulated-rig/prepareRepeatCoupling";
import type { ILineDrive } from "./ILineDrive";
import type { IStatedPoseCoupling } from "./IStatedPoseCoupling";
import { lineTurn } from "./lineTurn";
import { statedPoseCouplings } from "./statedPoseCouplings";

/**
 * Prepare every coordinate of a model from the few that a question states.
 *
 * The answer throws at the first coordinate that does not fit, unless somebody hears
 * it. Then a coordinate past its stop is told and taken as asked, a table is left at its
 * nearest end, and a joint that is unknown or driven by another one is told and left out.
 *
 * @param record The joints and what they follow, of one model or of several things that are
 *   coupled with each other.
 */
export function modelState(
  record: {
    readonly joints: readonly Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">[];
    readonly laws?: readonly IJointLaw[];
    readonly drives?: Readonly<Record<string, ILineDrive>>;
    readonly statedRig?: IAutoMovieModelProducts.IStatedRig | null;
  },
): (
  input: IAutoMovieModelReader.IState,
  tell?: Tell,
) => IAutoMovieModelReader.IState {
  const joints: Map<string, Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">> = new Map(
    record.joints.map((j) => [j.id, j]),
  );
  const rests: Map<string, readonly number[]> = new Map();
  for (const j of record.joints) rests.set(j.id, j.axes.map(({ home }) => home ?? 0));
  for (const channel of record.statedRig?.channels ?? []) {
    if (joints.has(channel.id)) continue;
    joints.set(channel.id, {
      id: channel.id,
      axes: [
        {
          channel: channel.id,
          direction: { x: 0, y: 0, z: 0 },
          unit: "m",
          range: channel.range
            ? [channel.range.least, channel.range.most]
            : null,
        },
      ],
    });
    rests.set(channel.id, [channel.rest]);
  }
  const laws: Map<string, ILaw> = new Map();
  for (const law of record.laws ?? []) {
    const { id, reversible, terms } = law;
    const leaders: readonly string[] = lawLeaders(law);
    if (
      !terms.length ||
      [id, ...leaders].some((joint) => joints.get(joint)?.axes.length !== 1)
    )
      throw new RangeError(`Invalid transmission at ${id}`);
    const drive: ILineDrive | undefined =
      record.drives && Object.hasOwn(record.drives, id)
        ? record.drives[id]
        : undefined;
    laws.set(id, {
      reversible,
      leaders,
      terms: terms.map((term) => prepareTerm(id, term, reversible, drive)),
    });
  }
  for (
    const extra of
    statedPoseCouplings(record.joints, record.statedRig, new Set(laws.keys()))
  ) {
    laws.set(extra.id, prepareStatedCoupling(extra));
  }
  const order: string[] = [];
  const done: Set<string> = new Set();
  const active: Set<string> = new Set();
  const stack: string[] = [];
  for (const id of joints.keys()) visit(id);
  return (
    input: IAutoMovieModelReader.IState,
    tell?: Tell,
  ): IAutoMovieModelReader.IState => {
    const rows: Map<string, readonly number[]> = new Map();
    /** The joints that the question moves, itself or by a coupling. */
    const asked: Set<string> = new Set();
    /** The coordinates told already, since a drive may bring back the one it was asked by. */
    const past: Set<string> = new Set();
    /** Supplied follower values for push inequalities when the leader is also supplied. */
    const pushed: Map<string, readonly number[]> = new Map();
    for (const [name, supplied] of Object.entries(input)) {
      if (
        joints.get(name)?.axes.length !== supplied?.length ||
        !Array.isArray(supplied)
      ) {
        miss([name], `Invalid coordinates for ${name}`, name);
        continue;
      }
      check(name, supplied);
      let id: string = name;
      let row: readonly number[] = supplied;
      let law: ILaw | undefined = laws.get(id);
      while (law?.reversible) {
        const [term] = law.terms;
        row = [couple(term!.id, term!.backward!, row[0]!)];
        id = term!.id;
        law = laws.get(id);
      }
      if (law) {
        if (
          law.push &&
          law.leaders.every((leader) => Object.hasOwn(input, leader))
        ) {
          pushed.set(id, row);
        } else {
          miss(
            [name],
            `Drive ${law.leaders.join(" and ")} instead of ${name}`,
            name,
          );
        }
      } else if (rows.has(id)) miss([name], `Multiple drives on ${id}`, name);
      else {
        rows.set(id, row);
        asked.add(id);
      }
    }
    for (const id of order) {
      const law: ILaw | undefined = laws.get(id);
      if (law?.leaders.some((leader) => asked.has(leader))) asked.add(id);
      let row: readonly number[];
      if (law) {
        const computed: number = law.terms
          .map(
            ({ id: leader, forward, times }) =>
              couple(leader, forward, rows.get(leader)![0]!) *
              (times === undefined ? 1 : rows.get(times)![0]!),
          )
          .reduce((sum, value) => sum + value);
        const given: readonly number[] | undefined = pushed.get(id);
        if (given !== undefined) {
          const val: number = given[0]!;
          if (val >= computed - 1e-12) {
            row = given;
            asked.add(id);
          } else {
            miss(
              [id],
              `Drive ${law.leaders.join(" and ")} instead of ${id}`,
              id,
            );
            row = [computed];
          }
        } else {
          row = [computed];
        }
      } else {
        const existing: readonly number[] | undefined = rows.get(id);
        row = existing !== undefined ? existing : rests.get(id)!;
      }
      // What rests past a stop is a fault of the model, which its assembly tells.
      if (!tell || asked.has(id)) check(id, row);
      rows.set(id, row);
    }
    return Object.fromEntries(order.map((id: string) => [id, rows.get(id)!]));

    function miss(
      segments: readonly (string | number)[],
      reason: string,
      value: string | number,
    ): void {
      if (!tell) throw new RangeError(reason);
      tell(segments, reason, value);
    }

    function check(id: string, row: readonly number[]): void {
      for (const [index, axis] of joints.get(id)!.axes.entries()) {
        const x: number = row[index]!;
        // Ratio coupling division or multiplication can overflow to Infinity.
        if (Math.abs(x) === Infinity)
          throw new RangeError(`Coordinate outside travel on ${id}.${axis.channel}`);
        const range = axis.range;
        if (!range || (x >= range[0] && x <= range[1]))
          continue;
        const reason: string = `Coordinate outside travel on ${id}.${axis.channel}`;
        if (past.has(reason)) continue;
        past.add(reason);
        miss([id, index], reason, x);
      }
    }

    function couple(leader: string, { ends, read }: IWay, x: number): number {
      if (!ends) return read(x);
      const [low, high] = ends;
      if (x < low || x > high) {
        const reason: string = `No transmission interval on ${leader}`;
        if (!past.has(reason)) {
          past.add(reason);
          miss([leader], reason, x);
        }
        return read(x < low ? low : high);
      }
      return read(x);
    }
  };

  /** Put a joint behind all that it follows. */
  function visit(id: string): void {
    if (done.has(id)) return;
    if (active.has(id))
      throw new RangeError(`Cyclic transmission through ${stack.slice(stack.indexOf(id)).join(", ")}`);
    active.add(id);
    stack.push(id);
    for (const leader of laws.get(id)?.leaders ?? [])
      visit(leader);
    stack.pop();
    active.delete(id);
    order.push(id);
    done.add(id);
  }
}

/** Read what one leader gives a follower, and back where a state may name the follower. */
function prepareTerm(
  follower: string, term: IJointLaw.ITerm, reversible: boolean, drive: ILineDrive | undefined,
): ITerm {
  const { id, times } = term;
  const by = times === undefined ? {} : { times };
  if (term.type === "ratio") {
    const { ratio } = term;
    if (!ratio && reversible)
      throw new RangeError("Cannot invert a zero ratio");
    return {
      id,
      ...by,
      forward: { read: (x) => x * ratio },
      ...(reversible && { backward: { read: (x: number) => x / ratio } }),
    };
  }
  if (term.table.length < 2)
    throw new RangeError("Missing travel table intervals");
  const xs: readonly number[] = term.table.map(({ leader }) => leader);
  const ys: readonly number[] = term.table.map((row) => row.follower);
  const sign: number = Math.sign(ys[1]! - ys[0]!);
  for (let k: number = 1; k < xs.length; ++k)
    if (
      xs[k]! <= xs[k -
      1]! ||
      (reversible &&
      sign * (ys[k]! -
      ys[k -
      1]!) <= 0)
    )
      throw new RangeError(`Ambiguous transmission table at ${follower}`);
  const [least, most] = sign < 0 ? [ys.at(-1)!, ys[0]!] : [ys[0]!, ys.at(-1)!];
  return {
    id,
    ...by,
    forward: {
      ends: [xs[0]!, xs.at(-1)!],
      read: drive ? (x) => lineTurn(drive, x) * (180 / Math.PI) : prepareInterpolateCoupling(xs, ys),
    },
    ...(reversible && {
      backward: {
        ends: [least, most] as const,
        read: sign > 0 ? prepareInterpolateCoupling(ys, xs) : prepareInterpolateCoupling([...ys].reverse(), [...xs].reverse()),
      },
    }),
  };
}

function prepareStatedCoupling(extra: IStatedPoseCoupling): ILaw {
  const { leader, rows, ratio, repeats, oneWay, push } = extra;
  if (ratio !== undefined) {
    return {
      reversible: false,
      ...(push ? { push: true } : {}),
      leaders: [leader],
      terms: [
        { id: leader, forward: { read: (x: number): number => x * ratio } },
      ],
    };
  }
  const table = rows!;
  const xs: readonly number[] = table.map(({ leader: at }) => at);
  const ys: readonly number[] = table.map(({ follower }) => follower);
  const low: number = xs[0]!;
  const high: number = xs.at(-1)!;
  let read: (x: number) => number;
  if (repeats) read = prepareRepeatCoupling(xs, ys);
  else {
    const interp: (x: number) => number = prepareInterpolateCoupling(xs, ys);
    if (oneWay === "greater")
      read = (x: number): number => Math.max(0, interp(x));
    else if (oneWay === "smaller")
      read = (x: number): number => Math.min(0, interp(x));
    else read = interp;
  }
  return {
    reversible: false,
    ...(push ? { push: true } : {}),
    leaders: [leader],
    terms: [
      {
        id: leader,
        forward: repeats ? { read } : { ends: [low, high], read },
      },
    ],
  };
}

/** What a joint follows. One that is reversible has one term. */
interface ILaw {
  readonly reversible: boolean;
  readonly push?: true;
  readonly leaders: readonly string[];
  readonly terms: readonly ITerm[];
}

interface ITerm {
  /** The leader. */
  readonly id: string;

  /** The joint whose travel multiplies what it gives. */
  readonly times?: string;
  readonly forward: IWay;
  readonly backward?: IWay;
}

/** One joint's travel from another's, between the ends of its table where it has one. */
interface IWay {
  readonly ends?: readonly [number, number];
  readonly read: (x: number) => number;
}

/** Hear what is wrong with asked coordinates: where they stand in the state, and why. */
type Tell = (
  segments: readonly (string | number)[],
  reason: string,
  value: string | number | null,
) => void;
