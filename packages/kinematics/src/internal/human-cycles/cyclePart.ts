import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanBase,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { isRecord } from "../human-mirror/isRecord";
import { motionFinding } from "../motion/motionFinding";
import type { ICycleClock } from "./ICycleClock";
import { INSTANT_FIELDS } from "./INSTANT_FIELDS";

export function cyclePart(
  clock: ICycleClock,
  part: IHumanAction.Part,
  index: number,
  errors: Registry.IRelative<string>[],
): readonly IHumanAction.Part[] {
  const root: readonly (string | number)[] = "props" in part
    ? ["parts", index, "props"]
    : ["parts", index];
  type Path = readonly (string | number)[];
  type ISupportContact = Context.IData<IAutoMovieMotionHumanBase.ISupportContact<string>>;

  function reject(
    path: Path, value: Registry.IRelative<string>["value"], expected: string,
    reason: string, kind: string = "reference", pass?: number,
  ): void {
    const finding: Registry.IRelative<string> = motionFinding(
      "motion.action",
      kind,
      [...root, ...path],
      value,
      expected,
      reason,
      "Provide " + expected + ".",
    );
    errors.push(
      pass === undefined
        ? finding
        : { ...finding, via: [{ segments: [], iteration: pass }] },
    );
  }

  function instant(name: string, path: Path, pass?: number): string {
    if (pass !== undefined) {
      if (name === clock.boundary)
        return pass + 1 === clock.count ? clock.successor : clock.first + (pass + 2);
      if (clock.local.has(name)) return name + (pass + 1);
    }
    if (!clock.published.has(name) && (pass === undefined || pass === 0))
      reject(path, name, "a published instant or an in-scope cycle name",
        "This reference has no instant in its scope.", "reference", pass);
    return name;
  }

  function isKeyed(field: string): boolean {
    return field === "keys" || field === "stances" || field === "path";
  }

  function opensInPass(name: string | undefined, field: string): boolean {
    return name !== undefined &&
      (clock.local.has(name) ||
      (isKeyed(field) &&
      name === clock.boundary));
  }

  function rows<T>(
    source: readonly T[], field: string, opening: (row: T) => string | undefined,
    bind: (
      row: T,
      path: Path,
      pass: number | undefined,
      after: boolean,
    ) => NoInfer<T>, base: Path = [],
  ): readonly T[] {
    const keyed: boolean = isKeyed(field);
    function local(row: T): boolean {
      return opensInPass(opening(row), field);
    }
    const out: T[] = [];
    let after: boolean = false;
    for (let i: number = 0; i < source.length;) {
      if (!local(source[i]!)) {
        out.push(bind(source[i]!, [...base, field, i], undefined, after));
        i++;
        continue;
      }
      if (keyed && after) {
        reject(
          [...base, field, i, "time"],
          opening(source[i]!)!,
          "one contiguous block of local keys",
          "A global key separates two parts of the cycle.",
          "timing",
        );
        return source;
      }
      const first: number = i;
      while (i < source.length && local(source[i]!)) i++;
      if (
        out.length + (i -
        first) * clock.count + source.length - i >
        0xffff_ffff
      ) {
        reject(
          [...base, field],
          clock.count,
          "a representable row count",
          "The repeated rows exceed the array length limit.",
          "parameter",
        );
        return source;
      }
      for (let pass: number = 0; pass < clock.count; pass++)
        for (let j: number = first; j < i; j++)
          out.push(bind(source[j]!, [...base, field, j], pass, false));
      after = true;
    }
    return out;
  }

  function window<T extends Pick<ISupportContact, "start" | "end">>(
    row: T, path: Path, pass?: number,
  ): T {
    if (pass !== undefined && row.end !== clock.boundary &&
        (row.end === undefined || !clock.local.has(row.end))) {
      if (pass === 0) reject([...path, "end"], row.end ?? null, "a local end or the boundary",
        "A repeated window cannot extend outside its pass.", "reference", pass);
      return row;
    }
    return {
      ...row,
      ...(row.start !== undefined && { start: instant(row.start, [...path, "start"], pass) }),
      ...(row.end !== undefined && { end: instant(row.end, [...path, "end"], pass) }),
    };
  }

  function bearing(
    row: ISupportContact,
    path: Path,
    pass?: number,
  ): ISupportContact {
    const { target, load, strideFor } = row;
    return {
      ...row,
      ...(strideFor !== undefined && { strideFor: instant(strideFor, [...path, "strideFor"], pass) }),
      ...(load && { load: {
        ...load,
        ...(load.start !== undefined && { start: instant(load.start, [...path, "load", "start"], pass) }),
        ...(load.end !== undefined && { end: instant(load.end, [...path, "load", "end"], pass) }),
      } }),
      ...(target && "type" in target && target.type === "seat" && target.contacts && { target: {
        ...target,
        contacts: target.contacts.map((link, i) => ({
          ...link,
          start: instant(link.start, [...path, "target", "contacts", i, "start"], pass),
          ...(link.end !== undefined && { end: instant(link.end, [...path, "target", "contacts", i, "end"], pass) }),
        })),
      } }),
    };
  }

  function timed<T extends { readonly time: string }>(
    row: T,
    path: Path,
    pass?: number,
  ): T {
    const time: string = instant(row.time, [...path, "time"], pass);
    return time === row.time ? row : { ...row, time };
  }

  if (part.type === "drive") {
    const { keys, advance, ...props } = part.props;
    let repeated: boolean = false;
    if (advance !== undefined && !(Math.abs(advance) <= Number.MAX_VALUE))
      reject(["advance"], advance, "a finite advance", "The travel increment is unbounded.", "parameter");
    const resolved: typeof keys = rows(keys, "keys", (key) => key.time, (
      key,
      path,
      pass,
      after,
    ) => {
      if (pass !== undefined) repeated = true;
      const { firstStop, ...value } = timed(key, path, pass);
      if (
        firstStop && (pass === undefined || (pass === 0 && key.stop !== undefined))
      )
        reject([...path, "firstStop"], firstStop, "a local key without stop",
          "Only a repeated key can stop exclusively on the first pass.", "parameter", pass);
      const ordinal: number = pass ?? (after ? clock.count - 1 : 0);
      // Babylon.js e6adb61287, packages/dev/core/src/Animations/animation.pure.ts:662-674
      // and test/unit/Animations/babylon.runtimeAnimation.test.ts:188-254. The increment is authored.
      const travel: number | "rest" = advance === undefined || key.travel === "rest" || ordinal === 0
        ? key.travel : key.travel + ordinal * advance;
      if (travel !== "rest" && !(Math.abs(travel) <= Number.MAX_VALUE))
        reject([...path, "travel"], key.travel, "a representable travel",
          "The indexed articulation travel overflows.", "parameter", ordinal);
      return { ...value, travel, ...(firstStop && pass === 0 && { stop: true }) };
    });
    if (advance !== undefined && !repeated)
      reject(["advance"], advance, "at least one local drive key",
        "The advance has no repeated key.", "parameter");
    return [{ type: "drive", props: { ...props, keys: resolved } }];
  }
  if (part.type === "support") {
    const { keys, stances, selfContacts, flights, contacts, ...props } = part.props;
    const common: Omit<typeof part.props, "contacts" | "stances"> = {
      ...props,
      ...(keys && { keys: rows(keys, "keys", (key) => key.time, timed) }),
      ...(selfContacts && { selfContacts: rows(selfContacts, "selfContacts", (
        row,
      ) => row.start, window) }),
      ...(flights && { flights: rows(flights, "flights", (row) => row.start, window) }),
    };
    if (stances) return [{ type: "support", props: {
      ...common,
      stances: rows(stances, "stances", (row) => row.time, (row, path, pass) => ({
        ...timed(row, path, pass),
        contacts: row.contacts.map((contact, i) => bearing(contact, [...path, "contacts", i], pass)),
      })),
    } }];
    return [
      {
        type: "support",
        props: {
          ...common,
          contacts: rows(
            contacts,
            "contacts",
            (row) => row.start,
            (row, path, pass) => window(bearing(row, path, pass), path, pass),
          ),
        },
      },
    ];
  }
  if (part.type === "custodyMove") {
    const { path, support, upright } = part.props;
    if (support?.start !== undefined)
      instant(support.start, ["support", "start"]);
    if (support?.end !== undefined) instant(support.end, ["support", "end"]);
    if (upright !== undefined) instant(upright, ["upright"]);
    return [
      {
        ...part,
        props: {
          ...part.props,
          path: rows(path, "path", (key) => key.time, timed),
        },
      },
    ];
  }
  if (part.type === "custodyCarry" || part.type === "keepClear") {
    instant(part.props.start, ["start"]);
    instant(part.props.end, ["end"]);
    return [part];
  }
  if (part.type === "gripOn") {
    for (const field of ["start", "time", "release", "back"] as const) {
      const name: string | undefined = part.props[field];
      if (name !== undefined) instant(name, [field]);
    }
    part.props.stages?.forEach((stage, i) => {
      instant(stage.start, ["stages", i, "start"]);
      if (stage.end !== undefined) instant(stage.end, ["stages", i, "end"]);
      if (stage.type === "trace")
        stage.times?.forEach((name, j) => instant(name, ["stages", i, "times", j]));
    });
    return [part];
  }
  if (part.type === "entered" || part.type === "enteredStanding" || part.type === "lie" ||
      part.type === "stand" || part.type === "ride") return [part];

  function opening(row: unknown): string | undefined {
    if (!isRecord(row)) return undefined;
    const name: unknown = row.start ?? row.time;
    return typeof name === "string" ? name : undefined;
  }

  /** Whether a value names an instant of the pass outside the rows that open in it. */
  function repeats(value: unknown, field: string): boolean {
    if (typeof value === "string")
      return INSTANT_FIELDS.has(field) &&
        (value === clock.boundary ||
        clock.local.has(value));
    if (Array.isArray(value))
      return value.some((row: unknown) => !opensInPass(opening(row), field) && repeats(row, field));
    return isRecord(value) &&
      Object.entries(value).some(([name, held]) => repeats(held, name));
  }

  function bind(
    value: unknown,
    field: string,
    path: Path,
    pass?: number,
  ): unknown {
    if (typeof value === "string") {
      if (!INSTANT_FIELDS.has(field)) return value;
      if (value === clock.boundary || clock.local.has(value))
        return instant(value, path, pass);
      if (pass === 0 && clock.published.has(value))
        reject(path, value, "an instant of the pass or the boundary",
          "A repeated operation cannot use an instant outside its pass.", "reference", pass);
      return value;
    }
    if (Array.isArray(value)) {
      const list: readonly unknown[] = value;
      if (
        pass !== undefined ||
        !list.some((row) => opensInPass(opening(row), field))
      )
        return list.map((row, i) => bind(row, field, [...path, i], pass));
      return rows(
        list,
        field,
        opening,
        (row, place, turn) => bind(row, field, place, turn),
        path.slice(0, -1),
      );
    }
    if (!isRecord(value)) return value;
    return Object.fromEntries(Object.entries(value).map(([name, held]) =>
      [name, bind(held, name, [...path, name], pass)]));
  }

  // An operation whose own window lies in the pass happens in every pass. One
  // that spans the passes happens once, and only its rows inside the pass repeat.
  const { type, ...body } = part;
  const held: unknown = "props" in body ? body.props : body;
  const passes: readonly (number | undefined)[] = repeats(held, type)
    ? Array.from({ length: clock.count }, (_, pass) => pass)
    : [undefined];
  return passes.map((pass): IHumanAction.Part => {
    const bound: unknown = bind(held, type, [], pass);
    return ("props" in body ? { type, props: bound } : { type, ...(bound as object) }) as IHumanAction.Part;
  });
}
