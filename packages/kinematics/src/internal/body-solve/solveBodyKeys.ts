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
 * @param props.plan The keys. They begin at their start.
 * @param props.pace The time constant of the bodies in seconds.
 * @param props.steps The Newton steps that it may take.
 * @param props.largest The bytes that it may take. A larger one is not begun.
 * @param props.held What an earlier solve found for a source.
 */
export function solveBodyKeys(props: {
  readonly actors: readonly { readonly body: Solve.IArticulatedBody }[];
  readonly freedoms: ReturnType<typeof prepareBodyFreedoms>;
  readonly plan: IBodyPlan;
  readonly pace: number;
  readonly steps: number;
  readonly largest: number;
  held(source: IBodySource): Solve.IConstrainedHeld | null;
}): solveBodyKeys.IResult {
  const { actors, freedoms, plan: { keys, readings, links, free }, pace, largest, held } = props;
  const offsets: readonly number[] = actors.map((_, a) => actors.slice(0, a).reduce((sum, { body }) => sum + body.count, 0));
  const width: number = actors.reduce((sum, { body }) => sum + body.count, 0);
  const change: Float64Array = new Float64Array(width), moving: Float64Array = new Float64Array(width);
  const views = (values: Float64Array): Float64Array[] =>
    actors.map(({ body }, a) => values.subarray(offsets[a]!, offsets[a]! + body.count));
  const changes: readonly Float64Array[] = views(change), rates: readonly Float64Array[] = views(moving);
  /** The distance of each key from its base, and its change. */
  const distances: readonly Float64Array[] = keys.map(({ start }) => Float64Array.from(start));
  const values: readonly Float64Array[] = keys.map(({ base, start }) => base.map((value, i) => value + start[i]!));

  function show({ reading, key, rate, shares }: IBodyPlan.IReading): void {
    change.set(values[key]!);
    moving.set(rate);
    for (const { key: other, weight } of shares) for (const [i, value] of distances[other]!.entries()) moving[i]! += weight * value;
    reading.moment.move(changes, rates);
  }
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
      kinds.some((kind, row) => kind === Solve.ConstrainedRow.preferred ? keys[item.key]!.site.sought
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
      return { size: actors[column.actor]!.body.count, terms: column.type === "change"
        ? [{ block: blockOf(item.key, column.actor), weight: 1 }]
        : item.shares.map(({ key, weight }) => ({ block: blockOf(key, column.actor), weight })) };
    });
    own.set(name, known);
    return known;
  };
  const seams = keys.flatMap(({ site: { jumps, time } }, key) => !jumps || keys[key - 1]?.site !== keys[key]!.site ? []
    : moved.map((a) => ({ a, time, key, jump: jumps[a] })));
  const bytes: number = weigh();
  if (bytes > largest) return { type: "large", bytes };

  const joined = [...links.flatMap((item) => moved.map((a) => linked(item, a))), ...seams.map(({ a, time, key, jump }) => {
    const { body } = actors[a]!;
    // The one before a jump and the one after it are a picture apart.
    const link = prepareJumpLink(body, jump ?? new Float64Array(body.count), Math.sqrt(pace * FRAMES));
    const both: Float64Array = new Float64Array(2 * body.count);
    return { group: { ...link.group, parts: [alone(blockOf(key - 1, a), body.count), alone(blockOf(key, a), body.count)] }, time,
      name: (row: number): string => `${body.variables[row % body.count]!.bone ?? "root"}.jump`,
      read(): void {
        both.set(own(key - 1, a));
        both.set(own(key, a), body.count);
        link.read(both, 0, body.count);
      },
      slope: link.slope };
  })];
  const given = loose.map((id) => {
    const block: number = looseBlock(id);
    return { ...freedoms.rows(id, starts[block]!), block };
  });
  const groups: readonly IBodyGroup[] = [
    ...kept.map(({ item, source, rows: { kinds, values: read, slopes } }): IBodyGroup => ({
      group: { kinds, values: read, slopes, parts: partsOf(item, source), ...source.bend ? { bend: source.bend } : {} },
      time: item.reading.moment.time, name: source.name, unit: source.unit, source })),
    ...joined.map(({ group, time, name }): IBodyGroup => ({ group, time, name, unit: () => ({ amount: 1, unit: "m" }), source: null })),
    ...given.map(({ group, name, unit, block }): IBodyGroup =>
      ({ group: { ...group, parts: [alone(block, sizes[block]!)] }, time: keys[0]!.site.time, name, unit, source: null })),
  ];
  const point: Float64Array = new Float64Array(count);
  for (const [key, distance] of distances.entries()) for (const a of moved)
    point.set(distance.subarray(offsets[a]!, offsets[a]! + actors[a]!.body.count), starts[blockOf(key, a)]!);
  for (const id of loose) point.set(freedoms.choices.get(id)!, starts[looseBlock(id)]!);
  const outcome: Solve.IConstrainedOutcome = Solve.prepareConstrainedDescent({
    sizes, weights: [...keys.flatMap(({ weight }) => moved.map(() => weight)), ...loose.map(() => CHOICE)],
    groups: groups.map(({ group }) => group),
    read(found): void {
      // The rows of the holds read what these groups take over, so they are read first.
      for (const item of given) item.read(found);
      for (const [key, { base }] of keys.entries()) for (const a of moved) {
        const from: number = starts[blockOf(key, a)]!, at: number = offsets[a]!;
        for (let i: number = 0; i < actors[a]!.body.count; ++i) {
          distances[key]![at + i] = found[from + i]!;
          values[key]![at + i] = base[at + i]! + found[from + i]!;
        }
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
  return { type: "solved", outcome, groups, values, distances, bytes };

  function own(key: number, a: number): Float64Array {
    return values[key]!.subarray(offsets[a]!, offsets[a]! + actors[a]!.body.count);
  }
  /** What is known of a source. Rows that it did not have press with nothing yet. */
  function resume(source: IBodySource, rows: number): Solve.IConstrainedHeld | null {
    const known: Solve.IConstrainedHeld | null = held(source);
    if (!known) return null;
    const forces: Float64Array = new Float64Array(rows);
    forces.set(known.forces);
    return { forces, penalty: known.penalty };
  }
  /** The rows that weigh the difference of two changes of one body. */
  function linked({ time, weight, before, after }: IBodyPlan.ILink, a: number) {
    const { body: { count: size, variables } } = actors[a]!;
    const read: Float64Array = new Float64Array(size);
    const slopes: Float64Array = new Float64Array(size * size);
    for (let i: number = 0; i < size; ++i) slopes[i * size + i] = weight;
    const terms = [[after, 1], [before, -1]] as const;
    const parts: readonly Solve.IConstrainedPart[] = [{ size, terms: terms.flatMap(([end, sign]) =>
      typeof end === "number" ? [{ block: blockOf(end, a), weight: sign }] : []) }];
    return {
      group: { kinds: new Uint8Array(size).fill(Solve.ConstrainedRow.preferred), values: read, slopes, parts },
      time, name: (row: number): string => `${variables[row]!.bone ?? "root"}.rate`,
      read(): void {
        const [to, from] = terms.map(([end]) => typeof end === "number" ? values[end]! : end) as [Float64Array, Float64Array];
        for (let i: number = 0; i < size; ++i) read[i] = weight * (to[offsets[a]! + i]! - from[offsets[a]! + i]!);
      },
      slope(): void {},
    };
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
    for (const { before, after } of links) for (const a of moved) {
      if (typeof before === "number" && typeof after === "number") join([blockOf(before, a), blockOf(after, a)]);
      numbers += actors[a]!.body.count ** 2;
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
  export type IResult =
    | { readonly type: "large"; readonly bytes: number }
    | ISolved;
  export interface ISolved {
    readonly type: "solved";
    readonly outcome: Solve.IConstrainedOutcome;
    /** The rows as the outcome left them, in the order of what it holds. */
    readonly groups: readonly IBodyGroup[];
    /** The change of each key, and its distance from the base. */
    readonly values: readonly Float64Array[];
    readonly distances: readonly Float64Array[];
    readonly bytes: number;
  }
}

function alone(block: number, size: number): Solve.IConstrainedPart {
  return { size, terms: [{ block, weight: 1 }] };
}
