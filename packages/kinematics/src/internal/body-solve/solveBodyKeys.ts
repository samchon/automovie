import { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";

import { FRAMES } from "./FRAMES";
import type { IBodyGroup } from "./IBodyGroup";
import type { IBodyPlan } from "./IBodyPlan";
import type { IBodySource } from "./IBodySource";
import type { prepareBodyFreedoms } from "./prepareBodyFreedoms";
import { prepareJumpLink } from "./prepareJumpLink";

/**
 * What a hold's free choice costs beside the change of a joint. The choice moves
 * no body, so it only decides between bodies that are as good.
 */
const CHOICE: number = Math.sqrt(Number.EPSILON);

/**
 * Solve the least change of some keys that keeps the limits of their instants.
 *
 * Only the bodies that rows join to a missed limit change, directly or through
 * others. The others would stay where they are, so they are no unknowns.
 *
 * @param props.plan The keys. They begin at their start. Nothing joins two of
 *   them but a jump of the reference and what a hold leaves free.
 * @param props.pace The time constant of the bodies in seconds.
 * @param props.steps The Newton steps that it may take.
 * @param props.held What an earlier solve found for a source.
 */
export function solveBodyKeys(props: {
  readonly actors: readonly { readonly body: Solve.IArticulatedBody }[];
  readonly freedoms: ReturnType<typeof prepareBodyFreedoms>;
  readonly plan: IBodyPlan;
  readonly pace: number;
  readonly steps: number;
  held(source: IBodySource): Solve.IConstrainedHeld | null;
}): solveBodyKeys.IResult {
  const { actors, freedoms, plan: { keys, readings, free }, pace, held } = props;
  const offsets: readonly number[] = actors.map((_, a) => actors.slice(0, a).reduce((sum, { body }) => sum + body.count, 0));
  /** The change of each key, and the part of each actor in it. */
  const values: readonly Float64Array[] = keys.map(({ base, start }) => base.map((value, i) => value + start[i]!));
  const views: readonly (readonly Float64Array[])[] = values.map((own) =>
    actors.map(({ body }, a) => own.subarray(offsets[a]!, offsets[a]! + body.count)));

  const show = ({ reading, key }: IBodyPlan.IReading): void => reading.moment.move(views[key]!);
  const judged = readings.flatMap((item) => {
    show(item);
    item.reading.moment.approach();
    return item.reading.moment.sources.flatMap((source) => {
      const rows: IBodySource.IRows = source.open();
      if (!rows.kinds.length) return [];
      source.read();
      return [{ item, source, rows, names: source.columns.flatMap(nameColumn) }];
    });
  });
  /** An actor, or a freedom that is unknown. */
  function nameColumn(column: IBodySource.IColumn): string[] {
    if (column.type !== "free") return [`actor ${column.actor}`];
    return free.includes(column.id) ? [`free ${column.id}`] : [];
  }
  const active: ReadonlySet<string> = findActive();
  /** The names that rows join to one that is missed or asked for. */
  function findActive(): Set<string> {
    const asked = new Set<string>(judged.flatMap(({ item, rows: { kinds, values: read }, names }) =>
      kinds.some((kind, row) => kind === Solve.ConstrainedRow.preferred ? item.sought
        : (kind === Solve.ConstrainedRow.atMost ? read[row]! : Math.abs(read[row]!)) > Solve.FEASIBLE) ? names : []));
    for (const { site: { jumps } } of keys) for (const [a, jump] of jumps?.entries() ?? []) if (jump) asked.add(`actor ${a}`);
    // A limit that is missed by less than its rows can tell concerns everyone.
    if (!asked.size) for (const { names } of judged) for (const name of names) asked.add(name);
    for (let size: number = 0; size < asked.size;) {
      size = asked.size;
      for (const { names } of judged) if (names.some((name) => asked.has(name))) for (const name of names) asked.add(name);
    }
    return asked;
  }

  const moved: readonly number[] = actors.flatMap((_, a) => active.has(`actor ${a}`) ? [a] : []);
  const loose: readonly string[] = free.filter((id) => active.has(`free ${id}`));
  const sizes: number[] = [...keys.flatMap(() => moved.map((a) => actors[a]!.body.count)),
    ...loose.map((id) => freedoms.choices.get(id)!.length)];
  const starts: number[] = [];
  let count: number = 0;
  for (const size of sizes) {
    starts.push(count);
    count += size;
  }
  const blockOf = (key: number, actor: number): number => key * moved.length + moved.indexOf(actor);
  const looseBlock = (id: string): number => keys.length * moved.length + loose.indexOf(id);

  // The rows that read the same columns share one list of parts.
  const lists = new Map<IBodyPlan.IReading, Map<string, readonly Solve.IConstrainedPart[]>>();
  const kept = judged.filter(({ names }) => names.some((name) => active.has(name)));
  const partsOf = (item: IBodyPlan.IReading, source: IBodySource): readonly Solve.IConstrainedPart[] => {
    const own = lists.get(item) ?? new Map<string, readonly Solve.IConstrainedPart[]>();
    lists.set(item, own);
    const name: string = source.columns.map((column) => `${column.type} ${column.type === "free" ? column.id : column.actor}`).join();
    const known = own.get(name) ?? source.columns.map((column): Solve.IConstrainedPart => {
      if (column.type === "free") return { size: freedoms.choices.get(column.id)!.length,
        terms: loose.includes(column.id) ? [{ block: looseBlock(column.id), weight: 1 }] : [] };
      const { actor } = column;
      return { size: actors[actor]!.body.count, terms: active.has(`actor ${actor}`) ? [{ block: blockOf(item.key, actor), weight: 1 }] : [] };
    });
    own.set(name, known);
    return known;
  };
  const seams = keys.flatMap(({ site: { jumps, time } }, key) => !jumps || keys[key - 1]?.site !== keys[key]!.site ? []
    : moved.map((a) => ({ a, time, key, jump: jumps[a] })));

  const joined = seams.map(({ a, time, key, jump }) => {
    const { body } = actors[a]!;
    // The one before a jump and the one after it are a picture apart.
    const link = prepareJumpLink(body, jump ?? new Float64Array(body.count), Math.sqrt(pace * FRAMES));
    const both: Float64Array = new Float64Array(2 * body.count);
    return { group: { ...link.group, parts: [alone(blockOf(key - 1, a), body.count), alone(blockOf(key, a), body.count)] }, time,
      name: (row: number): string => `${body.variables[row % body.count]!.bone ?? "root"}.jump`, unit: link.unit,
      read(): void {
        both.set(views[key - 1]![a]!);
        both.set(views[key]![a]!, body.count);
        link.read(both, 0, body.count);
      },
      slope: link.slope };
  });
  const given = loose.map((id) => {
    const block: number = looseBlock(id);
    return { ...freedoms.rows(id, starts[block]!), block };
  });
  const groups: readonly IBodyGroup[] = [
    ...kept.map(({ item, source, rows: { kinds, values: read, slopes } }): IBodyGroup => ({
      group: { kinds, values: read, slopes, parts: partsOf(item, source), ...source.bend ? { bend: source.bend } : {} },
      time: item.reading.moment.time, name: source.name, unit: source.unit, source })),
    ...joined.map(({ group, time, name, unit }): IBodyGroup => ({ group, time, name, unit, source: null })),
    ...given.map(({ group, name, unit, block }): IBodyGroup =>
      ({ group: { ...group, parts: [alone(block, sizes[block]!)] }, time: keys[0]!.site.time, name, unit, source: null })),
  ];
  const point: Float64Array = new Float64Array(count);
  for (const [key, { start }] of keys.entries()) for (const a of moved)
    point.set(start.subarray(offsets[a]!, offsets[a]! + actors[a]!.body.count), starts[blockOf(key, a)]!);
  for (const id of loose) point.set(freedoms.choices.get(id)!, starts[looseBlock(id)]!);
  const outcome: Solve.IConstrainedOutcome = Solve.prepareConstrainedDescent({
    sizes, weights: [...keys.flatMap(({ weight }) => moved.map(() => weight)), ...loose.map(() => CHOICE)],
    groups: groups.map(({ group }) => group),
    read(found): void {
      // The rows of the holds read what these groups take over, so they are read first.
      for (const item of given) item.read(found);
      for (const [key, { base }] of keys.entries()) for (const a of moved) {
        const from: number = starts[blockOf(key, a)]!, at: number = offsets[a]!;
        for (let i: number = 0; i < actors[a]!.body.count; ++i) values[key]![at + i] = base[at + i]! + found[from + i]!;
      }
      let shown: IBodyPlan.IReading | null = null;
      for (const { item, source } of kept) {
        if (item !== shown) show(item);
        shown = item;
        source.read();
      }
      for (const item of joined) item.read();
    },
    slope(): void {
      for (const { source } of kept) source.slope();
      for (const item of joined) item.slope();
    },
  })({ point, held: groups.map(({ source, group }) => source && resume(source, group.values.length)) }, props.steps);
  return { outcome, groups, values, bytes: weigh() };

  /** What is known of a source. Rows that it did not have press with nothing yet. */
  function resume(source: IBodySource, rows: number): Solve.IConstrainedHeld | null {
    const known: Solve.IConstrainedHeld | null = held(source);
    if (!known) return null;
    const forces: Float64Array = new Float64Array(rows);
    forces.set(known.forces);
    return { forces, penalty: known.penalty };
  }
  /**
   * The bytes of the joined system with its copy, and of the slopes and the
   * curvature of the rows.
   */
  function weigh(): number {
    const pairs = new Set<number>();
    const join = (blocks: readonly number[]): void => {
      for (const a of blocks) for (const b of blocks) if (a > b) pairs.add(a * sizes.length + b);
    };
    let numbers: number = 0;
    for (const { item, source, rows: { kinds } } of kept) {
      const parts = partsOf(item, source);
      join([...new Set(parts.flatMap(({ terms }) => terms.map(({ block }) => block)))]);
      const across: number = parts.reduce((sum, { size }) => sum + size, 0);
      numbers += across * (kinds.length + (source.bend ? across : 0));
    }
    for (const { a, key } of seams) {
      join([blockOf(key - 1, a), blockOf(key, a)]);
      numbers += 6 * actors[a]!.body.count ** 2;
    }
    let system: number = sizes.reduce((sum, size) => sum + size * size, 0);
    for (const pair of pairs) system += sizes[Math.floor(pair / sizes.length)]! * sizes[pair % sizes.length]!;
    return Float64Array.BYTES_PER_ELEMENT * (numbers + 2 * system);
  }
}

/** Companion types of {@link solveBodyKeys}. */
export namespace solveBodyKeys {
  export interface IResult {
    readonly outcome: Solve.IConstrainedOutcome;
    /** The rows as the outcome left them, in the order of what it holds. */
    readonly groups: readonly IBodyGroup[];
    /** The change of each key. */
    readonly values: readonly Float64Array[];
    /** What the rows and the joined system took. It is told, and bounds nothing. */
    readonly bytes: number;
  }
}

function alone(block: number, size: number): Solve.IConstrainedPart {
  return { size, terms: [{ block, weight: 1 }] };
}
