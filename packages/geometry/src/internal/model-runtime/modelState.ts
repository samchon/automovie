import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { couplingLeaders } from "../articulated-rig/couplingLeaders";
import { couplingTerms } from "../articulated-rig/couplingTerms";
import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import type { ILineDrive } from "./ILineDrive";
import { lineTurn } from "./lineTurn";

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
    readonly model: { readonly affordances: readonly { readonly id: string; readonly follows?: IAutoMovieAffordanceCoupling }[] };
    readonly drives?: Readonly<Record<string, ILineDrive>>;
  },
): (
  input: IAutoMovieModelReader.IState,
  tell?: Tell,
) => IAutoMovieModelReader.IState {
  const joints: Map<string, Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">> = new Map(
    record.joints.map((j) => [j.id, j]),
  );
  const laws: Map<string, ILaw> = new Map();
  for (const { id, follows } of record.model.affordances) {
    if (!follows) continue;
    const terms = couplingTerms(follows);
    if (
      !terms.length ||
      [id, ...couplingLeaders(follows)].some((joint) => joints.get(joint)?.axes.length !== 1)
    )
      throw new RangeError(`Invalid transmission at ${id}`);
    const reversible: boolean = follows.reversible === true;
    const drive: ILineDrive | undefined =
      record.drives && Object.hasOwn(record.drives, id) ? record.drives[id] : undefined;
    laws.set(id, { reversible, leaders: couplingLeaders(follows), terms: terms.map((term) => prepareTerm(id, term, reversible, drive)) });
  }
  const order: string[] = [];
  const done: Set<string> = new Set();
  for (const id of joints.keys()) visit(id, []);
  return (
    input: IAutoMovieModelReader.IState,
    tell?: Tell,
  ): IAutoMovieModelReader.IState => {
    const rows: Map<string, readonly number[]> = new Map();
    /** The joints that the question moves, itself or by a coupling. */
    const asked: Set<string> = new Set();
    /** The coordinates told already, since a drive may bring back the one it was asked by. */
    const past: Set<string> = new Set();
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
      if (law) miss([name], `Drive ${law.leaders.join(" and ")} instead of ${name}`, name);
      else if (rows.has(id)) miss([name], `Multiple drives on ${id}`, name);
      else {
        rows.set(id, row);
        asked.add(id);
      }
    }
    for (const id of order) {
      const law: ILaw | undefined = laws.get(id);
      if (law?.leaders.some((leader) => asked.has(leader))) asked.add(id);
      const row: readonly number[] = law
        ? [law.terms.map(({ id: leader, forward, times }) =>
            couple(leader, forward, rows.get(leader)![0]!) * (times === undefined ? 1 : rows.get(times)![0]!)).reduce((sum, value) => sum + value)]
        : (rows.get(id) ?? joints.get(id)!.axes.map(() => 0));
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
        const reason: string = `Coordinate outside travel on ${id}.${axis.channel}`;
        // Ratio coupling division or multiplication can overflow to Infinity.
        if (Math.abs(x) === Infinity) throw new RangeError(reason);
        if (
          !axis.range ||
          (x >= axis.range[0] &&
          x <= axis.range[1]) ||
          past.has(reason)
        )
          continue;
        past.add(reason);
        miss([id, index], reason, x);
      }
    }

    function couple(leader: string, { ends, read }: IWay, x: number): number {
      if (!ends) return read(x);
      const [low, high] = ends;
      const reason: string = `No transmission interval on ${leader}`;
      if ((x < low || x > high) && !past.has(reason)) {
        past.add(reason);
        miss([leader], reason, x);
      }
      return read(Math.max(low, Math.min(high, x)));
    }
  };

  /** Put a joint behind all that it follows. */
  function visit(id: string, path: readonly string[]): void {
    if (done.has(id)) return;
    const first: number = path.indexOf(id);
    if (first >= 0) throw new RangeError(`Cyclic transmission through ${path.slice(first).join(", ")}`);
    for (const leader of laws.get(id)?.leaders ?? []) visit(leader, [...path, id]);
    order.push(id);
    done.add(id);
  }
}

/** Read what one leader gives a follower, and back where a state may name the follower. */
function prepareTerm(
  follower: string, term: IAutoMovieAffordanceCoupling.ITerm, reversible: boolean, drive: ILineDrive | undefined,
): ITerm {
  const { id, times } = term;
  const by = times === undefined ? {} : { times };
  if (term.type === "ratio") {
    const { ratio } = term;
    if (!ratio && reversible) throw new RangeError("Cannot invert a zero ratio");
    return { id, ...by, forward: { read: (x) => x * ratio }, ...(reversible && { backward: { read: (x: number) => x / ratio } }) };
  }
  if (term.table.length < 2)
    throw new RangeError("Missing travel table intervals");
  const xs: readonly number[] = term.table.map(({ leader }) => leader);
  const ys: readonly number[] = term.table.map((row) => row.follower);
  const sign: number = Math.sign(ys[1]! - ys[0]!);
  for (let k: number = 1; k < xs.length; ++k)
    if (xs[k]! <= xs[k - 1]! || (reversible && sign * (ys[k]! - ys[k - 1]!) <= 0))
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

/** What a joint follows. One that is reversible has one term. */
interface ILaw {
  readonly reversible: boolean;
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
