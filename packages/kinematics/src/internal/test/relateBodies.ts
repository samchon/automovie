import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingAddress,
  IAutoMovieStagingRelation,
} from "@automovie/interface";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "./acceptStaged";

/**
 * A staging that was read and its schedule, written by hand from bodies and the relations
 * between them, so that a test of what follows from them needs no other service.
 *
 * Statement `i` is relation `i`, and behind the relations stand the instants and the
 * changes. The
 * phases are cut wherever a relation or a body begins or ends.
 */
export function relateBodies(props: relateBodies.IProps): relateBodies.IRelated {
  const location: IAutoMovieStaging["location"] = { file: "related.ts", line: 1, column: 1 };
  const moments: IAutoMovieResolvedMoment[] = [];
  const seconds: number[] = [];
  const add = (statement: IAutoMovieStagingAddress | null, side: IAutoMovieResolvedMoment["side"], second: number): number => {
    moments.push({ statement, side, second: second <= props.end ? second : null, between: null, shift: 0 });
    return seconds.push(second) - 1;
  };
  const start: number = props.start ?? 0;
  add(null, "begin", start);
  add(null, "end", props.end);
  const plain = (address: IAutoMovieStagingAddress): Omit<IAutoMovieResolvedStatement, "statement" | "from" | "to" | "frames"> => ({
    address, location, cuts: new Int32Array(0), bodies: new Int32Array(0), sets: [], statements: new Int32Array(0),
    moments: new Int32Array(0), coordinates: [], rank: null,
  });
  const relations: readonly IAutoMovieResolvedStatement[] = props.relations.map((one) => {
    const address: IAutoMovieStagingAddress = { path: [one.id], passes: [] };
    const [from, to] = [add(address, "begin", one.from ?? start), add(address, "end", one.to ?? NaN)];
    return {
      ...plain(address), rank: 100, from, to, frames: [one.a, one.b],
      ...(one.leadSeconds ? { moments: Int32Array.from([from, to, ...one.leadSeconds.map((second) => add(null, "at", second))]) } : {}),
      statement: {
        type: "relation", id: one.id, location, meet: one.meet ?? "frames", a: { type: "world" }, b: { type: "world" },
        during: { type: "interval", from: { type: "edge", statement: one.id, side: "begin" }, to: null },
        ...(one.lead === undefined ? {} : { lead: one.lead }),
      },
    };
  });
  const instants: readonly IAutoMovieResolvedStatement[] = Object.entries(props.instants ?? {}).map(([id, second]) => {
    const address: IAutoMovieStagingAddress = { path: [id], passes: [] };
    const at: number = add(address, "at", second);
    return { ...plain(address), from: at, to: at, frames: [], statement: { type: "instant", id, location } };
  });
  const changes: readonly IAutoMovieResolvedStatement[] = (props.changes ?? []).map(({ id, second, bodies }) => {
    const address: IAutoMovieStagingAddress = { path: [id], passes: [] };
    const at: number = add(address, "at", second);
    return {
      ...plain(address), bodies: Int32Array.from(bodies), from: at, to: at, frames: [],
      statement: { type: "replace", id, location, at: { type: "instant", id }, ends: [], begins: [] },
    };
  });
  const bodies: IAutoMovieResolvedStaging["bodies"] = props.bodies.map((one) => ({
    id: one.id ?? one.rig.id, rig: acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: one.rig })), fixed: one.fixed ?? false,
    start: null, from: one.from === undefined ? 0 : add(null, "begin", one.from), to: one.to === undefined ? 1 : add(null, "end", one.to),
  }));
  const cuts: readonly number[] = Array.from(new Set([
    start, props.end, ...[...relations, ...bodies].flatMap((one) => [seconds[one.from]!, seconds[one.to]!]),
  ])).filter((second) => second >= start && second <= props.end).sort((a, b) => a - b);
  const phases: readonly IAutoMovieResolvedPhase[] = (cuts.length === 1 ? [start] : cuts.slice(0, -1)).map((begin, index) => {
    const end: number = cuts[index + 1] ?? begin;
    return {
      interval: { start: begin, end }, from: seconds.indexOf(begin), to: seconds.indexOf(end),
      relations: Int32Array.from(relations.flatMap(({ from, to }, number) =>
        seconds[from]! <= begin && !(seconds[to]! < end) && !(seconds[to]! <= begin && begin < end) ? [number] : [])),
    };
  });
  return {
    staging: {
      staging: {
        type: "staging", id: "related", location, bodies: [], statements: [],
        tolerance: { distance: 0.005, angle: 0.5, time: 0.001 }, gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
      },
      bodies, moments, durations: [], statements: [...relations, ...instants, ...changes], choices: [], cycles: [],
    },
    schedule: { seconds: Float64Array.from(seconds), phases, missed: [] },
  };
}
export namespace relateBodies {
  /** What is asked. */
  export interface IProps {
    /** The bodies. */
    readonly bodies: readonly IBody[];

    /** What holds between them. */
    readonly relations: readonly IRelation[];

    /** The second of each named instant, not a number for one that never comes. */
    readonly instants?: Readonly<Record<string, number>>;

    /** Moments at which bodies change, each with the numbers of these bodies. */
    readonly changes?: readonly { readonly id: string; readonly second: number; readonly bodies: readonly number[] }[];

    /** Second at which the staging begins. Absent, 0. */
    readonly start?: number;

    /** Second at which the staging ends. */
    readonly end: number;
  }

  /** One body. */
  export interface IBody {
    /** Its rig. */
    readonly rig: IAutoMovieRig;

    /** Its id. Absent, that of the rig. */
    readonly id?: string;

    /** Whether its root stays where it is. Absent, not. */
    readonly fixed?: boolean;

    /** Second at which it begins to exist. Absent, the begin of the staging. */
    readonly from?: number;

    /** Second at which it ceases to exist. Absent, the end of the staging. */
    readonly to?: number;
  }

  /** One relation. */
  export interface IRelation {
    /** Its id. */
    readonly id: string;

    /** Its first frame. */
    readonly a: IAutoMovieResolvedFrame;

    /** Its second frame. */
    readonly b: IAutoMovieResolvedFrame;

    /** Second at which it begins. Absent, the begin of the staging. */
    readonly from?: number;

    /** Second at which it ends. Absent, it never does. */
    readonly to?: number;

    /** Who leads. Absent, the rules decide. */
    readonly lead?: AutoMovieResolvedNumbers<NonNullable<IAutoMovieStagingRelation["lead"]>>;

    /** The second of each key of a stated curve of `lead`, not a number for one that never comes. */
    readonly leadSeconds?: readonly number[];

    /** What meets. Absent, the frames. */
    readonly meet?: IAutoMovieStagingRelation["meet"];
  }

  /** The staging and its seconds. */
  export interface IRelated {
    /** The staging as it was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** Its seconds and phases. */
    readonly schedule: IAutoMovieResolvedSchedule;
  }
}
