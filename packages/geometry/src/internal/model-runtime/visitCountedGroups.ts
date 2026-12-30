import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCountedGroup,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { admittedCount } from "../model-draw/admittedCount";
import { countCeiling } from "../model-draw/countCeiling";

type Path = readonly (string | number)[];
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

// Only names that participate in resolution receive an index. In particular, a
// material, a source location, a label or a piece of text is not a template.
const REFERENCES = new Set([
  "id", "key", "use", "name", "part", "parts", "joint", "channel", "control",
  "from", "to", "base", "root", "by", "rides", "carries", "held", "walls",
  "clear", "things", "against", "site", "port", "axisId", "target", "parent",
  "child", "leader", "follower", "coordinate", "end", "frame", "on", "through",
  "sourcePart", "preferred", "hinge", "driver", "driven", "via", "link", "path",
  "of", "ends", "fitParts", "piece", "panel", "run", "opening", "openings", "edge", "mark",
  "figure", "at", "middle", "bend", "point", "a", "b", "left", "right",
  "forwardGroups", "materialPart", "sheetCarries", "bendCarries", "coverParts",
  "relationThings", "relationFrom", "bones", "line", "sameParts",
]);
// A garment's material name is a label. Its chart points, figures and
// external wearer sections are references even inside a formula or a site.
const GARMENT_REFERENCES = new Set([
  "id", "piece", "panel", "run", "edge", "opening", "openings", "site", "closure",
  "from", "to", "through", "bend", "middle", "point", "points", "toward", "about",
  "a", "b", "tip", "at", "pivot", "around", "section", "figure", "value", "values",
  "by", "numerator", "denominator", "degrees", "plus", "times", "x", "y", "z",
]);
const KEYS = new Set([
  "uses", "joins", "ports", "sites", "controls", "copies", "childPorts",
  "childSites", "childFormPorts", "childDrawings", "symmetries", "held",
  "carries", "walls", "holes", "lofts", "boundaries", "lines", "bands",
  "places", "fitParts", "points", "runs", "plus", "childHoles", "colors", "outlines", "sweepOutlines",
  "childOutlines", "childLoftOutlines", "sheetCarries", "bendCarries",
  "webs", "covers", "webLines", "coverParts", "drawingBodies",
  "relationThings", "relationFrom", "skinTubes", "skinCovers",
]);
const LIMIT = 0xffff_ffff;

/** Visit active bodies in declaration order. The scope ends at the end of the body. */
export function visitCountedGroups<Body extends {
  readonly groups?: readonly IAutoMovieCountedGroup<Body>[];
}>(
  groups: readonly IAutoMovieCountedGroup<Body>[],
  producer: string,
  tell: (finding: Finding) => void,
  add: (body: Body, path: Path) => void,
  active?: (
    group: IAutoMovieCountedGroup<Body>, path: Path, condition: <T>(value: T) => T,
  ) => boolean,
): void {
  const references = producer === "garment.cut" ? GARMENT_REFERENCES : REFERENCES;
  const rejected = new Set<string>();
  const scope = new Map<string, number>();
  walk(groups, [], 0, 1);

  function check(count: IAutoMovieCountedGroup.ICount, path: Path): boolean {
    if (admittedCount(count)) return true;
    const { name, value, least, reason, multipleOf = 1 } = count;
    const most: number | undefined = countCeiling(count);
    const signature: string = JSON.stringify([name, String(value), least, most, multipleOf, reason]);
    if (!rejected.has(signature)) {
      rejected.add(signature);
      tell({
        ...familyFinding(producer, "range", [...path, "count", name], value,
          reason, most === undefined
            ? count.multipleOf === undefined ? "Supply compatible count bounds." :
              "Supply a positive integer divisor and bounds containing a multiple of it."
            : multipleOf === 1 ? `State a whole count between ${least} and ${most}.` :
              `State a multiple of ${multipleOf} between ${least} and ${most}.`),
        ...(most !== undefined && { feasible: {
          kind: "range", minimum: least, maximum: most, unit: "", whole: true,
          ...(multipleOf !== 1 && { multipleOf }),
        } as const }),
      });
    }
    return false;
  }

  function walk(
    rows: readonly IAutoMovieCountedGroup<Body>[], parent: Path, flat: number, width: number,
  ): void {
    for (const [index, group] of rows.entries()) {
      const path = [...parent, "groups", index];
      // Selection can reject a group before its condition or its bodies are read.
      if (active && !active(group, path, condition)) continue;
      function condition<T>(value: T): T {
        return scope.size && value !== undefined
          ? resolve(value, "enabled", path, new Map()) as T
          : value;
      }
      const { count, first = 0, extra = 0, index: key } = group;
      const { value } = count;
      // Validate even the suffix beyond the requested prefix. Keep only a
      // cumulative end per section, never a table of all possible members.
      let capacity = 0;
      const ends = group.sections?.map(({ count: rows, each }, section) => {
        const at = [...path, "sections", section];
        const accept = check(rows, at);
        if (!each.length)
          tell(familyFinding(producer, "range", [...at, "each"], 0,
            "A section needs a nonempty row.", "Declare at least one body."));
        if (accept) capacity = Math.min(LIMIT, capacity + rows.value * each.length);
        return capacity;
      });
      const valid = check(ends && (countCeiling(count) ?? 0) > capacity
        ? { ...count, most: capacity } : count, path);
      const size = valid ? value + extra : 0;
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || scope.has(key + ".count")) {
        tell(familyFinding(producer, "range", [...path, "index"], key,
          "A group needs a distinct local index.", "Choose an unused identifier."));
        continue;
      }
      if (!Number.isSafeInteger(first) || !Number.isSafeInteger(extra) || (ends && extra !== 0) ||
          size < 0 || size * width > LIMIT || !Number.isSafeInteger(first + size) ||
          !Number.isSafeInteger(first - 1) || group.cycle?.length === 0) {
        tell(familyFinding(producer, "range", path, size,
          "Invalid index range or empty cycle.", "Supply a representable range and a non-empty cycle."));
        continue;
      }
      const tokens = names(key);
      scope.set(key + ".count", valid ? value : 0);
      scope.set(key + ".first", first);
      scope.set(key + ".last", first + size - 1);
      scope.set(key + ".half", Math.floor(size / 2));
      scope.set(key + ".middle", first + Math.floor((size - 1) / 2));
      if (valid) emit(size % 2 ? group.oddCount : group.evenCount,
        size % 2 ? "oddCount" : "evenCount", flat, width);
      if (size === 0) emit(group.empty, "empty", flat, width);
      else {
        const all = ends || group.each || group.afterFirst || group.beforeLast || group.even ||
          group.odd || group.cycle || (size % 2 === 0 && group.whenReflected) ||
          group.firstHalf || group.lastHalf;
        // A declaration can use a count solely to select a first, second,
        // middle or last member. Visit those indices once even when they coincide.
        const middle = Math.floor(size / 2);
        const next = (i: number): number => {
          if (all || (i === 0 && group.atSecond)) return i + 1;
          if (group.atMiddle && size % 2 && i < middle) return middle;
          return i < size - 1 ? size - 1 : size;
        };
        let section = 0;
        for (let i = 0; i < size; i = next(i)) {
          const ordinal = first + i;
          const place = flat * size + i;
          const reflected = (size + size / 2 - i) % size;
          scope.set(key, ordinal);
          scope.set(key + ".previous", ordinal - 1);
          scope.set(key + ".next", ordinal + 1);
          scope.set(key + ".reverse", first + (size - 1 - i));
          scope.set(key + ".flat", place);
          scope.set(key + ".number", place + 1);
          if (size % 2 === 0) scope.set(key + ".reflected", first + reflected);
          const copies = width * size;
          if (ends) {
            while (ends[section]! <= i) ++section;
            const row = group.sections![section]!.each;
            const offset = i - (ends[section - 1] ?? 0);
            const column = offset % row.length;
            scope.set(key + ".section", section);
            scope.set(key + ".row", Math.floor(offset / row.length));
            scope.set(key + ".column", column);
            emit(row[column], "sections", place, copies, section, "each", column);
          }
          emit(group.each, "each", place, copies);
          // A single selected index can enclose a second sequence. Bound
          // its highest flat index without counting the skipped suffix.
          const through = copies - size + i + 1;
          if (i === 1) emit(group.atSecond, "atSecond", place, through);
          if (i < Math.floor(size / 2)) emit(group.firstHalf, "firstHalf", place, copies);
          else if (i >= Math.ceil(size / 2)) emit(group.lastHalf, "lastHalf", place, copies);
          else emit(group.atMiddle, "atMiddle", place, through);
          if (i === 0) emit(group.atFirst, "atFirst", place, through);
          else emit(group.afterFirst, "afterFirst", place, copies);
          emit(i + 1 === size ? group.atLast : group.beforeLast,
            i + 1 === size ? "atLast" : "beforeLast", place, copies);
          emit(ordinal % 2 ? group.odd : group.even, ordinal % 2 ? "odd" : "even", place, copies);
          if (group.cycle) emit(group.cycle[i % group.cycle.length], "cycle", place, copies);
          if (size % 2 === 0 && reflected !== i)
            emit(group.whenReflected, "whenReflected", place, copies);
        }
      }
      for (const token of tokens) scope.delete(token);

      function emit(
        body: Body | undefined, branch: string, place: number, copies: number, ...suffix: (string | number)[]
      ): void {
        if (!body) return;
        const here = [...path, branch, ...suffix];
        const { groups: nested, ...own } = body;
        if (Object.keys(own).length) add(resolve(own, "", here, new Map()) as Body, here);
        if (nested) walk(nested, here, place, copies);
      }
    }
  }

  function names(key: string): string[] {
    return [key, ...["count", "first", "last", "previous", "next", "reverse", "flat",
      "number", "reflected", "middle", "half", "section", "row", "column"].map((field) => key + "." + field)];
  }

  function substitute(input: string): string {
    return input.includes("{")
      ? input.replace(/\{([a-zA-Z_]\w*(?:\.\w+)?)\}/g, (match, key: string) =>
        scope.has(key) ? String(scope.get(key)) : match)
      : input;
  }

  function resolve(
    input: unknown, field: string, path: Path, expressions: Map<object, unknown>, depth: number = 0,
  ): unknown {
    if (typeof input === "string") {
      if (field === "plus") {
        const sign = input.startsWith("-") ? -1 : 1;
        const token = sign < 0 ? input.slice(1) : input;
        if (token.startsWith("{") && token.endsWith("}")) {
          const value = scope.get(token.slice(1, -1));
          if (value !== undefined) return sign * value;
        }
      }
      return references.has(field) ? substitute(input) : input;
    }
    if (!input || typeof input !== "object" || ArrayBuffer.isView(input) ||
        input instanceof ArrayBuffer || field === "location") return input;
    if (Array.isArray(input)) {
      let copy: unknown[] | undefined;
      for (let i = 0; i < input.length; ++i) {
        const item: unknown = input[i];
        const next = field === "groups" && item && typeof item === "object" &&
            "index" in item && typeof item.index === "string" && scope.has(item.index + ".count")
          ? scopedChild(item, item.index, path)
          : resolve(item, typeof item === "string" ? field : "", path, expressions);
        if (!Object.is(item, next)) (copy ??= input.slice())[i] = next;
      }
      return copy ?? input;
    }
    if ("dimension" in input && typeof input.dimension === "string" &&
        !("model" in input) && input.dimension.startsWith("{") && input.dimension.endsWith("}")) {
      const index = scope.get(input.dimension.slice(1, -1));
      if (index !== undefined) return index;
    }
    const keys = depth || (field === "childFormPorts" ? 3 :
      field === "childPorts" || field === "childSites" || field === "openings" ? 2 :
        KEYS.has(field) ? 1 : 0);
    // Shared arithmetic subexpressions are evaluated under the same index
    // throughout this body. Keep that sharing when replacing their operands.
    const expression = !keys && ("operator" in input || "function" in input);
    if (expression && expressions.has(input)) return expressions.get(input);
    const entries = Object.entries(input);
    const named = keys ? new Map<string, unknown>() : undefined;
    let changed = false;
    for (const entry of entries) {
      const [name, value] = entry;
      const key = keys ? substitute(name) : name;
      if (named?.has(key)) {
        tell(familyFinding(producer, "duplicate", [...path, field, key], key,
          "Two entries have the same expanded name.", "Use distinct member names."));
        changed = true;
        continue;
      }
      const next = resolve(value, keys ? (references.has(field) || field === "plus" ? field : "") : name,
        path, expressions, Math.max(0, keys - 1));
      if (key !== name || !Object.is(next, value)) changed = true;
      if (named) named.set(key, next);
      else entry[1] = next;
    }
    const result = changed ? Object.fromEntries(named ?? entries) : input;
    if (expression) expressions.set(input, result);
    return result;
  }

  // An embedded assembly has its own indices. Its declarations can still
  // use the enclosing indices that have not been redeclared there.
  function scopedChild(input: object, key: string, path: Path): unknown {
    const saved = new Map<string, number>();
    for (const token of names(key)) {
      const value = scope.get(token);
      if (value !== undefined) saved.set(token, value);
      scope.delete(token);
    }
    try {
      return resolve(input, "", path, new Map());
    } finally {
      for (const [token, value] of saved) scope.set(token, value);
    }
  }
}
