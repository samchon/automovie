import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFinding } from "../motion/motionFinding";
import type { ICycleClock } from "./ICycleClock";

export function cyclePart(
  clock: ICycleClock,
  part: IHumanAction.Part,
  index: number,
  errors: Registry.IRelative<string>[],
): IHumanAction.Part {
  type Path = readonly (string | number)[];
  type ISupportContact = Context.IData<IAutoMovieMotionHumanBase.ISupportContact<string>>;

  function reject(
    path: Path, value: Registry.IRelative<string>["value"], expected: string,
    reason: string, kind: string = "reference", pass?: number,
  ): void {
    const finding: Registry.IRelative<string> = motionFinding("motion.action", kind,
      ["parts", index, "props", ...path], value, expected, reason, "Provide " + expected + ".");
    errors.push(pass === undefined ? finding : { ...finding, via: [{ segments: [], iteration: pass }] });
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

  function rows<T>(
    source: readonly T[], field: string, opening: (row: T) => string | undefined,
    bind: (row: T, path: Path, pass: number | undefined, after: boolean) => NoInfer<T>,
  ): readonly T[] {
    const keyed: boolean = field === "keys" || field === "stances" || field === "path";
    function local(row: T): boolean {
      const name: string | undefined = opening(row);
      return name !== undefined && (clock.local.has(name) || (keyed && name === clock.boundary));
    }
    const out: T[] = [];
    let after: boolean = false;
    for (let i: number = 0; i < source.length;) {
      if (!local(source[i]!)) {
        out.push(bind(source[i]!, [field, i], undefined, after));
        i++;
        continue;
      }
      if (keyed && after) {
        reject([field, i, "time"], opening(source[i]!)!, "one contiguous block of local keys",
          "A global key separates two parts of the cycle.", "timing");
        return source;
      }
      const first: number = i;
      while (i < source.length && local(source[i]!)) i++;
      if (out.length + (i - first) * clock.count + source.length - i > 2 ** 32 - 1) {
        reject([field], clock.count, "a representable row count",
          "The repeated rows exceed the array length limit.", "parameter");
        return source;
      }
      for (let pass: number = 0; pass < clock.count; pass++)
        for (let j: number = first; j < i; j++)
          out.push(bind(source[j]!, [field, j], pass, false));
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

  function bearing(row: ISupportContact, path: Path, pass?: number): ISupportContact {
    const { target, load, strideFor } = row;
    return {
      ...row,
      ...(strideFor !== undefined && { strideFor: instant(strideFor, [...path, "strideFor"], pass) }),
      ...(load && { load: {
        ...load,
        ...(load.start !== undefined && { start: instant(load.start, [...path, "load", "start"], pass) }),
        ...(load.end !== undefined && { end: instant(load.end, [...path, "load", "end"], pass) }),
      } }),
      ...(target?.type === "seat" && target.contacts && { target: {
        ...target,
        contacts: target.contacts.map((link, i) => ({
          ...link,
          start: instant(link.start, [...path, "target", "contacts", i, "start"], pass),
          ...(link.end !== undefined && { end: instant(link.end, [...path, "target", "contacts", i, "end"], pass) }),
        })),
      } }),
    };
  }

  function timed<T extends { readonly time: string }>(row: T, path: Path, pass?: number): T {
    const time: string = instant(row.time, [...path, "time"], pass);
    return time === row.time ? row : { ...row, time };
  }

  switch (part.type) {
    case "drive": {
      const { keys, advance, ...props } = part.props;
      let repeated: boolean = false;
      if (advance !== undefined && !(Math.abs(advance) <= Number.MAX_VALUE))
        reject(["advance"], advance, "a finite advance", "The travel increment is unbounded.", "parameter");
      const resolved: typeof keys = rows(keys, "keys", (key) => key.time, (key, path, pass, after) => {
        if (pass !== undefined) repeated = true;
        const { firstStop, ...value } = timed(key, path, pass);
        if (firstStop && (pass === undefined || (pass === 0 && key.stop !== undefined)))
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
      return { type: "drive", props: { ...props, keys: resolved } };
    }
    case "support": {
      const { keys, stances, selfContacts, flights, contacts, ...props } = part.props;
      const common: Omit<typeof part.props, "contacts" | "stances"> = {
        ...props,
        ...(keys && { keys: rows(keys, "keys", (key) => key.time, timed) }),
        ...(selfContacts && { selfContacts: rows(selfContacts, "selfContacts", (row) => row.start, window) }),
        ...(flights && { flights: rows(flights, "flights", (row) => row.start, window) }),
      };
      if (stances) return { type: "support", props: {
        ...common,
        stances: rows(stances, "stances", (row) => row.time, (row, path, pass) => ({
          ...timed(row, path, pass),
          contacts: row.contacts.map((contact, i) => bearing(contact, [...path, "contacts", i], pass)),
        })),
      } };
      return { type: "support", props: {
        ...common,
        contacts: rows(contacts, "contacts", (row) => row.start, (row, path, pass) =>
          window(bearing(row, path, pass), path, pass)),
      } };
    }
    case "custodyMove": {
      const { path, support, upright } = part.props;
      if (support?.start !== undefined) instant(support.start, ["support", "start"]);
      if (support?.end !== undefined) instant(support.end, ["support", "end"]);
      if (upright !== undefined) instant(upright, ["upright"]);
      return { ...part, props: { ...part.props, path: rows(path, "path", (key) => key.time, timed) } };
    }
    case "custodyCarry":
    case "keepClear":
      instant(part.props.start, ["start"]);
      instant(part.props.end, ["end"]);
      return part;
    case "gripOn":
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
      return part;
    case "entered":
    case "enteredStanding":
    case "lie":
    case "stand":
    case "ride":
      return part;
    default:
      reject([], part.type, "an operand with known cycle references",
        "This operation cannot be bound to a repeated clock.", "service");
      return part;
  }
}
