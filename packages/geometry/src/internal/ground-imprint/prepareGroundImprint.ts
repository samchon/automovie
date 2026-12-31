import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { tanBinary64 } from "../binary64/binary64Operations/tanBinary64";
import { carriedDepth } from "./carriedDepth";
import type { IImprintColumn } from "./IImprintColumn";
import type { IImprintEvent } from "./IImprintEvent";
import type { IImprintSpot } from "./IImprintSpot";
import type { ImprintColumns } from "./ImprintColumns";
import { createImprintColumns } from "./createImprintColumns";
import { faultsOfImprint } from "./faultsOfImprint";
import { liftOfLoad } from "./liftOfLoad";
import { listImprintEvents } from "./listImprintEvents";
import { readImprintSink } from "./readImprintSink";
import { readImprintedGround } from "./readImprintedGround";
import { readLowerSide } from "./readLowerSide";
import { slideImprint } from "./slideImprint";
import { spreadImprint } from "./spreadImprint";

/**
 * Press every contact into the ground in the order of time.
 *
 * @reference [Sumner, O'Brien & Hodgins, Animating Sand, Mud, and Snow](https://doi.org/10.1111/1467-8659.00301): column-lattice ground displacement and repose sliding
 */
export function prepareGroundImprint(
  props: AutoMovieGeometryGroundImprint.IProps,
): IAutoMovieResult<
  AutoMovieGeometryGroundImprint.IPrepared,
  IAutoMovieConstraintError,
  null
> {
  const { ground, material, contacts }: AutoMovieGeometryGroundImprint.IProps = props;
  const errors: IAutoMovieConstraintError[] = faultsOfImprint(material);
  if (errors.length > 0) return { success: false, value: null, errors };
  const { compliance, depth, compression, repose, spacing, deviation } = material;
  // The slope of a bilinear cell is at most the root of 2 times that of its edges.
  const limit: number =
    repose === 90
      ? Infinity
      : (spacing * tanBinary64((repose * Math.PI) / 180)) / Math.SQRT2;

  const warnings: IAutoMovieConstraintError[] = [];
  const told: Set<string> = new Set();
  function warnPath(
    path: string,
    value: unknown,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    if (told.has(path)) return;
    told.add(path);
    warnings.push({
      domain: "constraint",
      kind: "range",
      severity: "warning",
      path,
      value,
      expected,
      reason,
      fix,
    });
  }
  function warn(
    contact: number,
    field: string,
    value: unknown,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    warnPath(`$input.contacts[${contact}]${field}`, value, expected, reason, fix);
  }

  const columns: ImprintColumns = createImprintColumns(
    (x: number, z: number): number => ground.height(x, z),
    spacing,
  );

  // A contact is posed only from its start on, so those that wait hold no body.
  interface ICursor {
    readonly events: Generator<IImprintEvent, undefined, undefined>;
    readonly contact: number;
    /** Film second of the next event. */
    time: number;
    /** The next event, or null before the contact starts. */
    next: IImprintEvent | null;
  }
  const heap: ICursor[] = [];
  const before = (a: ICursor, b: ICursor): boolean =>
    a.time < b.time || (a.time === b.time && a.contact < b.contact);
  const siftUp = (idx: number): void => {
    while (idx > 0) {
      const parent: number = (idx - 1) >> 1;
      if (!before(heap[idx]!, heap[parent]!)) break;
      const tmp: ICursor = heap[idx]!;
      heap[idx] = heap[parent]!;
      heap[parent] = tmp;
      idx = parent;
    }
  };
  const siftDown = (idx: number): void => {
    const n: number = heap.length;
    while (true) {
      let best: number = idx;
      const left: number = (idx << 1) + 1;
      const right: number = left + 1;
      if (left < n && before(heap[left]!, heap[best]!)) best = left;
      if (right < n && before(heap[right]!, heap[best]!)) best = right;
      if (best === idx) break;
      const tmp: ICursor = heap[idx]!;
      heap[idx] = heap[best]!;
      heap[best] = tmp;
      idx = best;
    }
  };
  for (const [index, contact] of contacts.entries()) {
    const before: number = warnings.length;
    const ordered: boolean = contact.end >= contact.start;
    if (ordered === false)
      warn(
        index,
        ".end",
        contact.end,
        `An end at or after ${contact.start} seconds.`,
        "A contact that ends before it starts presses nothing and is left out.",
        "End the contact after its start.",
      );
    const downward: boolean = contact.load === undefined || contact.load >= 0;
    if (downward === false)
      warn(
        index,
        ".load",
        contact.load,
        "A load of at least 0.",
        "A body that is pulled up presses nothing and is left out.",
        "State the load downwards.",
      );
    if (warnings.length === before) {
      heap.push({
        events: listImprintEvents(contact, index, spacing),
        contact: index,
        time: contact.start,
        next: null,
      });
      siftUp(heap.length - 1);
    }
  }
  const changed: Set<IImprintColumn> = new Set();
  const prints: AutoMovieGeometryGroundImprint.IPrint[] = [];
  const bounds: AutoMovieGeometryGroundImprint.IExtent[] = [];
  const sinks: [time: number, sink: number][][] = contacts.map(() => []);
  // Columns on which each body presses now, and how many press on a column.
  const under: Map<number, readonly IImprintColumn[]> = new Map();
  const presses: Map<IImprintColumn, number> = new Map();
  function leave(contact: number): readonly IImprintColumn[] {
    const left: readonly IImprintColumn[] = under.get(contact) ?? [];
    under.delete(contact);
    for (const column of left) {
      const count: number = presses.get(column)! - 1;
      if (count === 0) presses.delete(column);
      else presses.set(column, count);
    }
    return left;
  }

  const onUnsettled = (): void => {
    warnPath(
      "$input.material.deviation",
      deviation,
      "A deviation reachable above binary64 rounding for the ground height.",
      "Repose sliding stopped because transfers fell below binary64 rounding before reaching deviation.",
      "Increase deviation or reduce spacing.",
    );
  };

  while (heap.length > 0) {
    const top: ICursor = heap[0]!;
    const { time, contact, surface }: IImprintEvent = top.next ?? takeEvent(top.events);
    // A contact ends with its leaving, so another event follows every pose.
    if (surface !== null) {
      top.next = takeEvent(top.events);
      top.time = top.next.time;
      siftDown(0);
    } else {
      const last: ICursor = heap.pop()!;
      if (heap.length > 0) {
        heap[0] = last;
        siftDown(0);
      }
    }
    // What a body no longer covers can slide.
    const active: Set<IImprintColumn> | undefined =
      limit === Infinity ? undefined : new Set(leave(contact));
    if (surface === null && active === undefined) continue;
    const moved: Set<IImprintColumn> = new Set();
    if (surface !== null) {
      let lowerSide: Map<number, Map<number, number>>;
      try {
        lowerSide = readLowerSide(surface, spacing);
      } catch (err: unknown) {
        if (err instanceof RangeError)
          return {
            success: false,
            value: null,
            errors: [{
              domain: "constraint",
              kind: "range",
              severity: "error",
              path: `$input.contacts[${contact}].surface`,
              value: time,
              expected: "A surface within safe lattice index bounds.",
              reason: err.message,
              fix: "Translate the surface closer to the origin or increase spacing.",
            }],
          };
        throw err;
      }
      const spots: IImprintSpot[] = [];
      let firm: number = -Infinity;
      for (const [x, row] of lowerSide)
        for (const [z, lower] of row) {
          const column: IImprintColumn = columns(x, z);
          const candidateFirm: number = column.ground - depth - lower;
          if (candidateFirm > firm) firm = candidateFirm;
          spots.push({ column, lower, touch: column.height - lower });
        }
      if (spots.length === 0)
        warn(
          contact,
          ".surface",
          time,
          "A body that covers a lattice point.",
          `At this second the body lies between the points of the lattice of ${spacing} m, so it leaves no print there.`,
          "Use a smaller spacing.",
        );
      const { load }: AutoMovieGeometryGroundImprint.IContact = contacts[contact]!;
      const free: number =
        load === undefined || spots.length === 0
          ? 0
          : liftOfLoad(spots, carriedDepth(compliance, load, spacing));
      const lift: number = load === undefined ? free : Math.max(free, firm);
      if (firm > free)
        warn(
          contact,
          load === undefined ? ".surface" : ".load",
          load ?? time,
          `A print of at most ${depth} m.`,
          load === undefined
            ? "The stated pose reaches below the depth to which the ground yields, so the body stands in firm ground."
            : "The ground carries only a part of the load above the depth to which it yields. The body stands on firm ground.",
          load === undefined ? "Raise the body." : "Spread the load, or state a deeper ground.",
        );
      sinks[contact]!.push([time, 0 - lift]);
      const pressed: Map<IImprintColumn, number> | undefined =
        compression < 1 ? new Map() : undefined;
      const heldList: IImprintColumn[] | undefined = active === undefined ? undefined : [];
      for (const { column, lower, touch } of spots) {
        const contactTouch: number = touch!;
        if (contactTouch < lift) continue;
        // Where the body only rests, the column keeps its height to the last digit.
        const height: number =
          contactTouch === lift
            ? column.height
            : Math.min(
                column.height,
                Math.max(lower + lift, column.ground - depth),
              );
        if (height < column.height) moved.add(column);
        pressed?.set(column, (column.height - height) * (1 - compression));
        if (heldList !== undefined) {
          heldList.push(column);
          presses.set(column, (presses.get(column) ?? 0) + 1);
        }
        column.height = height;
      }
      if (heldList !== undefined) under.set(contact, heldList);
      if (moved.size > 0 && pressed !== undefined)
        for (const column of spreadImprint(columns, pressed)) moved.add(column);
    }
    if (active !== undefined) {
      for (const column of moved) active.add(column);
      for (const column of slideImprint(
        columns,
        active,
        (column: IImprintColumn): boolean => presses.has(column),
        limit,
        deviation,
        onUnsettled,
      ))
        moved.add(column);
    }
    if (moved.size === 0) continue;
    let deepest: number = 0;
    let minX: number = Infinity, maxX: number = -Infinity;
    let minZ: number = Infinity, maxZ: number = -Infinity;
    for (const column of moved) {
      minX = Math.min(minX, column.x);
      maxX = Math.max(maxX, column.x);
      minZ = Math.min(minZ, column.z);
      maxZ = Math.max(maxZ, column.z);
      const displacement: number = column.height - column.ground;
      deepest = Math.max(deepest, -displacement);
      column.history.push([time, displacement]);
      changed.add(column);
    }
    bounds.push({ minX, maxX, minZ, maxZ });
    prints.push({ contact, time, depth: deepest });
  }

  const zero = (): number => 0;
  const readers = sinks.map((steps, contact) =>
    steps.length === 0 ? zero : readImprintSink(steps, contacts[contact]!.end),
  );
  return {
    success: true,
    value: {
      at: readImprintedGround(ground, spacing, changed),
      prints,
      affected: { spacing, bounds },
      sunk: (contact: number): ((t: number) => number) =>
        readers[contact] ?? zero,
    },
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}

/** The next event of a contact that has not left yet. */
function takeEvent(events: Generator<IImprintEvent, undefined, undefined>): IImprintEvent {
  return events.next().value!;
}
