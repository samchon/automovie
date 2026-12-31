import type {
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import { prepareRepeatCoupling } from "../articulated-rig/prepareRepeatCoupling";
import { weldDistance } from "../mesh-topology/weldDistance";
import { setOwnProperty } from "../part-model/setOwnProperty";
import type { ILineDrive } from "./ILineDrive";
import type { IStatedPoseCoupling } from "./IStatedPoseCoupling";
import { lineTurn } from "./lineTurn";
import { preparePushedPlaces } from "./preparePushedPlaces";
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

  // Index joints in topological order so per-query updates touch only commanded
  // coordinates and their transitive dependents instead of re-evaluating all N laws.
  const count: number = order.length;
  const indexOf: Map<string, number> = new Map();
  const orderedJoints: Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">[] =
    new Array(count);
  const orderedRests: (readonly number[])[] = new Array(count);
  for (let i: number = 0; i < count; ++i) {
    const id: string = order[i]!;
    indexOf.set(id, i);
    orderedJoints[i] = joints.get(id)!;
    orderedRests[i] = rests.get(id)!;
  }
  const orderedLaws: (IIndexedLaw | undefined)[] = new Array(count);
  const dependents: number[][] = Array.from({ length: count }, () => []);
  for (let i: number = 0; i < count; ++i) {
    const raw: ILaw | undefined = laws.get(order[i]!);
    if (raw === undefined) continue;
    const terms: IIndexedTerm[] = raw.terms.map((term) => ({
      leaderId: term.id,
      leaderIndex: indexOf.get(term.id)!,
      timesIndex: term.times === undefined ? -1 : indexOf.get(term.times)!,
      forward: term.forward,
      ...(term.backward !== undefined ? { backward: term.backward } : {}),
    }));
    const leaderIndices: number[] = raw.leaders.map((leader) => indexOf.get(leader)!);
    for (let k: number = 0; k < leaderIndices.length; ++k) {
      const list: number[] = dependents[leaderIndices[k]!]!;
      if (list[list.length - 1] !== i) list.push(i);
    }
    orderedLaws[i] = {
      reversible: raw.reversible,
      ...(raw.push ? { push: raw.push } : {}),
      leaders: raw.leaders,
      terms,
    };
  }

  // Precompute the exact rest state once and flag any rest interval or travel faults.
  const baseRows: (readonly number[])[] = new Array(count);
  const baseIntervalFaultIndices: number[] = [];
  const baseRangeFaultIndices: number[] = [];
  for (let i: number = 0; i < count; ++i) {
    const law: IIndexedLaw | undefined = orderedLaws[i];
    let row: readonly number[];
    if (law !== undefined) {
      // Negative zero is the additive identity for either sign of zero.
      let sum: number = -0;
      let hitInterval: boolean = false;
      for (let t: number = 0; t < law.terms.length; ++t) {
        const term: IIndexedTerm = law.terms[t]!;
        const x: number = baseRows[term.leaderIndex]![0]!;
        let value: number;
        if (term.forward.ends !== undefined) {
          const [low, high] = term.forward.ends;
          if (x < low || x > high) {
            hitInterval = true;
            value = term.forward.read(x < low ? low : high);
          } else {
            value = term.forward.read(x);
          }
        } else {
          value = term.forward.read(x);
        }
        sum +=
          term.timesIndex === -1
            ? value
            : value * baseRows[term.timesIndex]![0]!;
      }
      if (hitInterval) baseIntervalFaultIndices.push(i);
      row = [sum];
    } else {
      row = orderedRests[i]!;
    }
    baseRows[i] = row;
    const axes = orderedJoints[i]!.axes;
    for (let k: number = 0; k < axes.length; ++k) {
      const x: number = row[k]!;
      if (Math.abs(x) === Infinity) {
        baseRangeFaultIndices.push(i);
        break;
      }
      const range = axes[k]!.range;
      if (range !== null) {
        if (x >= range[0] && x <= range[1]) continue;
        baseRangeFaultIndices.push(i);
        break;
      }
    }
  }

  return (
    input: IAutoMovieModelReader.IState,
    tell?: Tell,
  ): IAutoMovieModelReader.IState => {
    let hasInput: boolean = false;
    for (const key in input) {
      if (Object.hasOwn(input, key)) {
        hasInput = true;
        break;
      }
    }
    if (
      !hasInput &&
      baseIntervalFaultIndices.length === 0 &&
      (tell !== undefined || baseRangeFaultIndices.length === 0)
    ) {
      const out: Record<string, readonly number[]> = {};
      for (let i: number = 0; i < count; ++i)
        setOwnProperty(out, order[i]!, baseRows[i]!);
      return out;
    }

    const overrides: Map<number, readonly number[]> = new Map();
    /** The joints that the question moves, itself or by a coupling. */
    const asked: Set<number> = new Set();
    const askedQueue: number[] = [];
    /** The coordinates told already, since a drive may bring back the one it was asked by. */
    let past: Set<string> | undefined;
    /** Supplied follower values for push inequalities when the leader is also supplied. */
    let pushed: Map<number, readonly number[]> | undefined;
    let pushedIndices: number[] | undefined;

    for (const name in input) {
      if (!Object.hasOwn(input, name)) continue;
      const supplied: readonly number[] | undefined = input[name];
      const nameIdx: number | undefined = indexOf.get(name);
      const width: number | undefined = supplied?.length;
      if (
        nameIdx === undefined ||
        orderedJoints[nameIdx]!.axes.length !== width ||
        !Array.isArray(supplied)
      ) {
        miss([name], `Invalid coordinates for ${name}`, name);
        continue;
      }
      check(nameIdx, supplied);
      let idx: number = nameIdx;
      let row: readonly number[] = supplied;
      let law: IIndexedLaw | undefined = orderedLaws[idx];
      while (law?.reversible) {
        const term: IIndexedTerm = law.terms[0]!;
        row = [couple(term.leaderId, term.backward!, row[0]!)];
        idx = term.leaderIndex;
        law = orderedLaws[idx];
      }
      if (law !== undefined) {
        if (
          law.push &&
          law.leaders.every((leader) => Object.hasOwn(input, leader))
        ) {
          pushed ??= new Map();
          pushed.set(idx, row);
          pushedIndices ??= [];
          pushedIndices.push(idx);
        } else {
          miss(
            [name],
            `Drive ${law.leaders.join(" and ")} instead of ${name}`,
            name,
          );
        }
      } else if (overrides.has(idx)) {
        miss([name], `Multiple drives on ${order[idx]!}`, name);
      } else {
        overrides.set(idx, row);
        if (!asked.has(idx)) {
          asked.add(idx);
          askedQueue.push(idx);
        }
      }
    }

    for (let q: number = 0; q < askedQueue.length; ++q) {
      const deps: readonly number[] = dependents[askedQueue[q]!]!;
      for (let d: number = 0; d < deps.length; ++d) {
        const dep: number = deps[d]!;
        if (!asked.has(dep)) {
          asked.add(dep);
          askedQueue.push(dep);
        }
      }
    }

    const evalList: number[] = askedQueue;
    // Only additional checks need a membership set distinct from the
    // commanded coordinates whose travel faults the caller must hear.
    const inEval: Set<number> = pushedIndices === undefined &&
      baseIntervalFaultIndices.length === 0 &&
      (tell !== undefined || baseRangeFaultIndices.length === 0)
      ? asked
      : new Set(asked);
    if (pushedIndices !== undefined) {
      for (let i: number = 0; i < pushedIndices.length; ++i) {
        const pIdx: number = pushedIndices[i]!;
        if (!inEval.has(pIdx)) {
          inEval.add(pIdx);
          evalList.push(pIdx);
          const stackPush: number[] = [pIdx];
          while (stackPush.length > 0) {
            const deps: readonly number[] = dependents[stackPush.pop()!]!;
            for (let d: number = 0; d < deps.length; ++d) {
              const dep: number = deps[d]!;
              if (!inEval.has(dep)) {
                inEval.add(dep);
                evalList.push(dep);
                stackPush.push(dep);
              }
            }
          }
        }
      }
    }
    for (let i: number = 0; i < baseIntervalFaultIndices.length; ++i) {
      const idx: number = baseIntervalFaultIndices[i]!;
      if (!inEval.has(idx)) {
        inEval.add(idx);
        evalList.push(idx);
      }
    }
    if (!tell) {
      for (let i: number = 0; i < baseRangeFaultIndices.length; ++i) {
        const idx: number = baseRangeFaultIndices[i]!;
        if (!inEval.has(idx)) {
          inEval.add(idx);
          evalList.push(idx);
        }
      }
    }
    if (evalList.length > 1) evalList.sort((a, b) => a - b);

    for (let e: number = 0; e < evalList.length; ++e) {
      const idx: number = evalList[e]!;
      const law: IIndexedLaw | undefined = orderedLaws[idx];
      let row: readonly number[];
      if (law !== undefined) {
        let computed: number = -0;
        let leads: number = 0;
        const terms: readonly IIndexedTerm[] = law.terms;
        for (let t: number = 0; t < terms.length; ++t) {
          const term: IIndexedTerm = terms[t]!;
          const leaderRow: readonly number[] =
            overrides.get(term.leaderIndex) ?? baseRows[term.leaderIndex]!;
          leads = leaderRow[0]!;
          const part: number = couple(term.leaderId, term.forward, leads);
          if (term.timesIndex === -1) {
            computed += part;
          } else {
            const timesRow: readonly number[] =
              overrides.get(term.timesIndex) ?? baseRows[term.timesIndex]!;
            computed += part * timesRow[0]!;
          }
        }
        const given: readonly number[] | undefined = pushed?.get(idx);
        if (given !== undefined) {
          // A push has one term, so the last leader read is its only one.
          if (mayStand(law.push!(leads), given[0]!)) {
            row = given;
            asked.add(idx);
          } else {
            miss(
              [order[idx]!],
              `Drive ${law.leaders.join(" and ")} instead of ${order[idx]!}`,
              order[idx]!,
            );
            row = [computed];
          }
        } else {
          row = [computed];
        }
        overrides.set(idx, row);
      } else {
        row = overrides.get(idx) ?? baseRows[idx]!;
      }
      // What rests past a stop is a fault of the model, which its assembly tells.
      if (!tell || asked.has(idx)) check(idx, row);
    }

    const out: Record<string, readonly number[]> = {};
    for (let i: number = 0; i < count; ++i)
      setOwnProperty(out, order[i]!, baseRows[i]!);
    for (const [idx, row] of overrides)
      setOwnProperty(out, order[idx]!, row);
    return out;

    function miss(
      segments: readonly (string | number)[],
      reason: string,
      value: string | number,
    ): void {
      if (!tell) throw new RangeError(reason);
      tell(segments, reason, value);
    }

    function check(idx: number, row: readonly number[]): void {
      const joint = orderedJoints[idx]!;
      const axes = joint.axes;
      for (let index: number = 0; index < axes.length; ++index) {
        const axis = axes[index]!;
        const x: number = row[index]!;
        // Ratio coupling division or multiplication can overflow to Infinity.
        if (Math.abs(x) === Infinity)
          throw new RangeError(
            `Coordinate outside travel on ${joint.id}.${axis.channel}`,
          );
        const range = axis.range;
        if (!range || (x >= range[0] && x <= range[1]))
          continue;
        const reason: string = `Coordinate outside travel on ${joint.id}.${axis.channel}`;
        if (past?.has(reason)) continue;
        past ??= new Set();
        past.add(reason);
        miss([joint.id, index], reason, x);
      }
    }

    function couple(leader: string, { ends, read }: IWay, x: number): number {
      if (!ends) return read(x);
      const [low, high] = ends;
      if (x < low || x > high) {
        const reason: string = `No transmission interval on ${leader}`;
        if (!past?.has(reason)) {
          past ??= new Set();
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
      ...(!term.stay && { ends: [xs[0]!, xs.at(-1)!] as const }),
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

/** Whether a pushed follower may stand at a place, from where it touches to its farthest one. */
function mayStand({ behind, far }: ReturnType<Places>, place: number): boolean {
  const least: number = Math.min(behind, far);
  const most: number = Math.max(behind, far);
  return place >= least - weldDistance(Math.max(1, Math.abs(least)))
    && place <= most + weldDistance(Math.max(1, Math.abs(most)));
}

function prepareStatedCoupling(extra: IStatedPoseCoupling): ILaw {
  const { leader, rows, ratio, repeats, oneWay, push } = extra;
  const pushes: { readonly push?: Places } = push ? { push: preparePushedPlaces(extra) } : {};
  if (ratio !== undefined) {
    return {
      reversible: false,
      ...pushes,
      leaders: [leader],
      terms: [
        { id: leader, forward: { read: (x: number): number => x * ratio } },
      ],
    };
  }
  const table = rows!;
  const xs: readonly number[] = table.map(({ leader: at }) => at);
  const ys: readonly number[] = table.map(({ follower }) => follower);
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
    ...pushes,
    leaders: [leader],
    terms: [
      {
        id: leader,
        // Stated tables hold their endpoint values beyond the outer rows.
        // A push sum still needs a transmission interval for its inverse.
        forward: push ? { ends: [xs[0]!, xs.at(-1)!], read } : { read },
      },
    ],
  };
}

/** What a joint follows. One that is reversible has one term. */
interface ILaw {
  readonly reversible: boolean;
  readonly push?: Places;
  readonly leaders: readonly string[];
  readonly terms: readonly ITerm[];
}

/** Where a pushed follower may stand over its leader. */
type Places = ReturnType<typeof preparePushedPlaces>;

interface IIndexedLaw {
  readonly reversible: boolean;
  readonly push?: Places;
  readonly leaders: readonly string[];
  readonly terms: readonly IIndexedTerm[];
}

interface IIndexedTerm {
  readonly leaderId: string;
  readonly leaderIndex: number;
  readonly timesIndex: number;
  readonly forward: IWay;
  readonly backward?: IWay;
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
