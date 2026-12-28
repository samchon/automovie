import { AutoMovieGeometryModel, AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IBoundPartReference } from "./IBoundPartReference";
import type { IBoundPartTree } from "./IBoundPartTree";
import type { IPartGiven } from "./IPartGiven";
import type { IPartModelSource } from "./IPartModelSource";
import { dropAbsentUses } from "./dropAbsentUses";
import { resolvePartDraw } from "./resolvePartDraw";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];
type Units = Readonly<Record<string, AutoMovieModelUnit>>;

/**
 * Decide every size and choice of a tree of part uses, and which of its occurrences stand.
 *
 * Of several statements of one size the first of these holds: what the tree is given, the values
 * of the copy, those of the use, its bindings, what its draw fixes, and then what it draws. A draw
 * has names of its own. A size around it reaches it by a binding, or where it does not name it.
 *
 * An occurrence without a seed draws from the seed around it by its path, in which a copy goes by
 * its key. So an occurrence keeps its sizes whatever is added, removed or moved beside it.
 *
 * A registered model is not entered. What the occurrence gives to it is stated in `references`,
 * and the model binds itself under that, so equal occurrences are one model.
 *
 * @param given What an occurrence of this tree gives to its root.
 * @param copy The keyed root placement with its source in the declared use.
 */
export function bindPartTree(
  id: string,
  root: IAutoMoviePartUse,
  models: IPartModelSource,
  given?: IPartGiven,
  copy?: IOccurrence["copy"],
): IBoundPartTree {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const told: Set<string> = new Set();
  const copies: Map<string, IAutoMoviePartUse> = new Map();
  const references: Map<string, IBoundPartReference> = new Map();
  const coursePaths: Set<string> = new Set();
  const bound: IAutoMoviePartUse = bindUse({
    use: root,
    path: [id],
    at: ["root"],
    around: { values: given?.values ?? {}, units: given?.units ?? {}, choices: {}, seed: () => undefined },
    given,
    ...(copy && { copy }),
  });
  const normalizeCoursePath = (path: readonly string[]): string | null => {
    if (coursePaths.size === 0) return null;
    let changed: boolean = false;
    const acc: string[] = [];
    for (let i: number = 0; i < path.length; ++i) {
      const seg: string = path[i]!;
      if (i > 0 && seg.endsWith("]")) {
        const open: number = seg.lastIndexOf("[");
        if (open > 0) {
          const base: string = seg.slice(0, open);
          if (coursePaths.has(JSON.stringify([...acc, base]))) {
            acc.push(base);
            changed = true;
            continue;
          }
        }
      }
      acc.push(seg);
    }
    return changed ? JSON.stringify(acc) : null;
  };
  return {
    root: bound,
    copies,
    references,
    copyAt(path: readonly string[]): IAutoMoviePartUse | undefined {
      const direct = copies.get(JSON.stringify(path));
      if (direct !== undefined) return direct;
      const normalized = normalizeCoursePath(path);
      return normalized === null ? undefined : copies.get(normalized);
    },
    referenceAt(path: readonly string[]): IBoundPartReference | undefined {
      const direct = references.get(JSON.stringify(path));
      if (direct !== undefined) return direct;
      const normalized = normalizeCoursePath(path);
      return normalized === null ? undefined : references.get(normalized);
    },
    errors,
    warnings,
  };

  function bindUse(occurrence: IOccurrence): IAutoMoviePartUse {
    const { use, path, at, around, copy } = occurrence;
    const target: IAutoMoviePartUse | null =
      use.part.type === "reference" ? models.resolve(use.part.id) : null;
    const stated: IStated = readStated(occurrence, target);
    const own: number | undefined = readSeed(occurrence);
    // Most occurrences draw nothing, so a seed is derived when it is first read.
    let derived: number | undefined;
    const seed = (): number | undefined => {
      if (own !== undefined || derived !== undefined) return own ?? derived;
      const outer: number | undefined = around.seed();
      if (outer !== undefined) derived = AutoMovieGeometryRandom.deriveNumericSeed(outer, ...path);
      return derived;
    };
    let values: Readonly<Record<string, number>> = stated.values;
    let choices: Readonly<Record<string, string>> = around.choices;
    if (use.draw !== undefined) {
      const drawn = resolvePartDraw(use.draw, seed(), stated.values);
      const placed = (finding: Finding): Finding => ({
        ...finding,
        segments: placeOf(finding.segments, stated.places) ?? [...at, "draw", ...finding.segments],
      });
      for (const finding of drawn.errors) tell(errors, placed(finding));
      for (const finding of drawn.warnings) tell(warnings, placed(finding));
      values = { ...values, ...drawn.values };
      choices = { ...choices, ...drawn.choices };
    }
    const units: Units = {
      ...occurrence.given?.units,
      ...use.draw?.units,
    };
    if (copy === undefined && use.course !== undefined && use.copies === undefined)
      coursePaths.add(JSON.stringify(path));
    const preserved = {
      ...(use.location && { location: use.location }),
      ...(use.mirror && { mirror: use.mirror }),
      ...(copy === undefined && use.course && { course: use.course }),
    };
    const { part } = use;
    if (part.type === "reference") {
      if (part.id === "")
        tell(errors, finding("range", [...at, "part", "id"], part.id,
          "A non-empty part-model identifier", "Referenced part-model id cannot be empty.",
          "Specify a registered part-model id."));
      references.set(JSON.stringify(path), {
        at: [...at, "part"],
        ...(target !== null && giveTo(part.id, target, { values, units, own, seed })),
      });
      const detail: IAutoMoviePartUse["detail"] = copy?.value.detail ?? use.detail ?? target?.detail;
      return { part, ...preserved, ...(detail && { detail }) };
    }
    // Only the uses of an assembly read what stands around them.
    const bound: IAutoMoviePartUse["part"] = part.type === "assembly"
      ? bindAssembly(part, path, [...at, "part"], {
          values: extend(around.values, values),
          units: extend(around.units, units),
          choices,
          seed,
        })
      : part;
    const detail: IAutoMoviePartUse["detail"] = copy?.value.detail ?? use.detail;
    if (
      bound === part &&
      use.draw === undefined &&
      Object.keys(values).length === 0 &&
      detail === use.detail &&
      (copy === undefined || use.course === undefined)
    )
      return use;
    return {
      part: bound,
      ...preserved,
      ...(detail && { detail }),
      values,
      draw: { family: use.draw?.family ?? "", units },
    };
  }

  /** What an occurrence gives to a registered model, or nothing where the model stands as declared. */
  function giveTo(
    model: string,
    target: IAutoMoviePartUse,
    { values, units, own, seed }: {
      readonly values: Readonly<Record<string, number>>;
      readonly units: Units;
      readonly own: number | undefined;
      readonly seed: () => number | undefined;
    },
  ): Pick<IBoundPartReference, "given"> {
    const { cyclic, draws } = models.outline(model);
    // What contains itself is told by whoever compiles it, and has no sizes to give on.
    if (cyclic) return {};
    const seeded: boolean = target.seed !== undefined || target.draw?.seed !== undefined;
    const lent: number | undefined = !draws ? undefined : seeded ? own : seed();
    if (Object.keys(values).length === 0 && lent === undefined) return {};
    return { given: { values, units, ...(lent !== undefined && { seed: lent }) } };
  }

  /** The seed that an occurrence states itself. */
  function readSeed({ use, copy, at, given }: IOccurrence): number | undefined {
    const [seed, place]: readonly [number | undefined, Path] = given?.seed !== undefined
      ? [given.seed, at]
      : copy?.value.seed !== undefined
        ? [copy.value.seed, copy.at]
        : use.seed !== undefined
          ? [use.seed, at]
          : [use.draw?.seed, [...at, "draw"]];
    if (seed === undefined || Number.isSafeInteger(seed)) return seed;
    tell(errors, finding("range", [...place, "seed"], seed, "A safe integer seed",
      `Seed ${seed} is not a safe integer.`,
      "Supply a safe integer seed or omit it to inherit the enclosing stream."));
    return AutoMovieGeometryRandom.deriveNumericSeed(seed);
  }

  /** The sizes that an occurrence states, with the place of each statement that holds. */
  function readStated(
    { use, copy, at, around, given }: IOccurrence,
    target: IAutoMoviePartUse | null,
  ): IStated {
    const values: Record<string, number> = {};
    const places: Map<string, Path> = new Map();
    const state = (
      from: Readonly<Partial<Record<string, number>>> | undefined,
      place: Path | null,
    ): void => {
      for (const [name, value] of Object.entries(from ?? {})) {
        if (value === undefined) continue;
        values[name] = value;
        if (place === null) places.delete(name);
        else places.set(name, [...place, name]);
      }
    };
    const own: Units = use.draw?.units ?? {};
    const theirs: Units = target?.draw?.units ?? {};
    state(use.draw?.fixed, [...at, "draw", "fixed"]);
    for (const [name, expression] of Object.entries(use.bindings ?? {})) {
      const value = AutoMovieGeometryModel.evaluatePartExpression(
        expression,
        around.values,
        around.units,
        unitOf(own, name) ?? unitOf(theirs, name),
      );
      const place: Path = [...at, "bindings", name];
      if (value.success) state({ [name]: value.value }, [...at, "bindings"]);
      else
        for (const error of value.errors)
          tell(errors, { ...error, segments: [...place, ...error.segments] });
    }
    state(use.values, [...at, "values"]);
    if (copy !== undefined) state(copy.value.values, [...copy.at, "values"]);
    // The occurrence that gives a size is not here, so a fault is told at the draw that reads it.
    state(given?.values, null);
    for (const name of Object.keys(own)) {
      const other: string | undefined = unitOf(theirs, name);
      if (other === undefined || other === own[name]) continue;
      tell(errors, finding("range", [...at, "draw", "units", name], own[name]!, other,
        `The model has ${name} in ${other || "no unit"}, not in ${own[name] || "no unit"}.`,
        "State the size in the unit of the model."));
    }
    return { values, places };
  }

  function bindAssembly(
    assembly: IAutoMoviePartAssembly,
    path: readonly string[],
    at: Path,
    around: IAround,
  ): IAutoMoviePartAssembly {
    const uses: Record<string, IAutoMoviePartUse> = {};
    const absent: Set<string> = new Set();
    let changed: boolean = false;
    let joined: ReadonlyMap<string, ReadonlySet<string | undefined>> | undefined;
    for (const [name, use] of Object.entries(assembly.uses)) {
      const place: Path = [...at, "uses", name];
      const stands: boolean = AutoMovieGeometryModel.holdsChoice(
        around.choices,
        use.when,
        (fault) => tell(errors, fault.finding("partModel.bind", place)),
      );
      // A course beside copies is still a conflict for the assembler to report.
      if (!stands || (use.copies?.length === 0 && use.course === undefined)) {
        absent.add(name);
        continue;
      }
      const bound: IAutoMoviePartUse = use.copies === undefined
        ? bindUse({ use, path: [...path, name], at: place, around })
        : bindCopies((joined ??= joinedCopies(assembly)).get(name), name, use, use.copies, path, place, around);
      changed ||= bound !== use;
      setOwn(uses, name, bound);
    }
    if (absent.size > 0) return dropAbsentUses({ ...assembly, uses }, absent);
    return changed ? { ...assembly, uses } : assembly;
  }

  /** @param joined Keys of the copies that a join names. Undefined among them stands for each copy. */
  function bindCopies(
    joined: ReadonlySet<string | undefined> | undefined,
    name: string,
    use: IAutoMoviePartUse,
    rows: readonly IAutoMoviePartCopy[],
    path: readonly string[],
    at: Path,
    around: IAround,
  ): IAutoMoviePartUse {
    const first: Map<string, number> = new Map();
    const own: IAutoMoviePartCopy[] = [];
    for (const [i, copy] of rows.entries()) {
      const place: Path = [...at, "copies", i];
      const known: number | undefined = first.get(copy.key);
      if (copy.key === "") {
        tell(errors, finding("range", [...place, "key"], copy.key, "A non-empty copy key",
          `Copy at index ${i} under "${name}" has an empty key.`,
          "Give each repeated copy a unique non-empty key."));
        continue;
      }
      if (known !== undefined) {
        tell(errors, finding("duplicate", [...place, "key"], copy.key, "Unique copy keys within one repeated use",
          `Duplicate copy key "${copy.key}" at index ${i} (first declared at index ${known}).`,
          "Rename one of the duplicate copy keys."));
        continue;
      }
      first.set(copy.key, i);
      if (copy.frame !== undefined && (joined?.has(undefined) || joined?.has(copy.key)))
        tell(errors, finding("conflict", [...place, "frame"], copy.key, "Either a copy frame or a structural join, not both",
          `Copy "${copy.key}" of "${name}" specifies both a copy frame and a structural join.`,
          "Remove the copy frame or disconnect the structural join for this occurrence."));
      // The assembler names a copy so.
      const below: readonly string[] = [...path, `${name}[${copy.key}]`];
      copies.set(
        JSON.stringify(below),
        bindUse({ use, path: below, at, around, copy: { value: copy, at: place } }),
      );
      const { key, frame, detail } = copy;
      own.push({ key, ...(frame && { frame }), ...(detail && { detail }) });
    }
    return {
      part: use.part,
      ...(use.location && { location: use.location }),
      ...(use.mirror && { mirror: use.mirror }),
      ...(use.course && { course: use.course }),
      copies: own,
    };
  }

  /** Tell a finding once, however many copies of a use meet it. */
  function tell(list: Finding[], entry: Finding): void {
    const text: string = JSON.stringify([entry.severity, entry.segments, entry.reason]);
    if (told.has(text)) return;
    told.add(text);
    list.push(entry);
  }
}

/** One occurrence and what stands around it. */
interface IOccurrence {
  readonly use: IAutoMoviePartUse;
  readonly path: readonly string[];

  /** Place of the use in the declaration. */
  readonly at: Path;
  readonly around: IAround;
  readonly copy?: { readonly value: IAutoMoviePartCopy; readonly at: Path };
  readonly given?: IPartGiven | undefined;
}

/** What an occurrence can read of the assembly that holds it. */
interface IAround {
  readonly values: Readonly<Record<string, number>>;
  readonly units: Units;
  readonly choices: Readonly<Record<string, string>>;

  /** Read the seed that its occurrences derive theirs from. */
  readonly seed: () => number | undefined;
}

interface IStated {
  readonly values: Readonly<Record<string, number>>;

  /** Where the statement of a size stands. */
  readonly places: ReadonlyMap<string, Path>;
}

/** Where a size stands that a draw finds wrong. */
function placeOf(segments: Path, places: ReadonlyMap<string, Path>): Path | undefined {
  const [field, name, ...rest] = segments;
  return field === "fixed" && typeof name === "string" && rest.length === 0
    ? places.get(name)
    : undefined;
}

/** What stands in an assembly: what stands around it, and what it states itself. */
function extend<Value>(
  around: Readonly<Record<string, Value>>,
  own: Readonly<Record<string, Value>>,
): Readonly<Record<string, Value>> {
  return Object.keys(own).length === 0 ? around : { ...around, ...own };
}

function unitOf(units: Units, name: string): AutoMovieModelUnit | undefined {
  return Object.hasOwn(units, name) ? units[name] : undefined;
}

/** The copies of each use that a join names, by the name of the use. */
function joinedCopies({ joins }: IAutoMoviePartAssembly): ReadonlyMap<string, ReadonlySet<string | undefined>> {
  const joined: Map<string, Set<string | undefined>> = new Map();
  const note = ({ use, key }: IAutoMoviePartRef): void => {
    const keys = joined.get(use);
    if (keys === undefined) joined.set(use, new Set([key]));
    else keys.add(key);
  };
  for (const { from, to } of Object.values(joins)) {
    note(from);
    note(to);
  }
  return joined;
}

/** Enter a use by its name, which may be any text. */
function setOwn(uses: Record<string, IAutoMoviePartUse>, name: string, value: IAutoMoviePartUse): void {
  Object.defineProperty(uses, name, { value, enumerable: true, configurable: true, writable: true });
}

function finding(
  kind: IAutoMovieModelReader.Finding,
  segments: Path,
  value: Finding["value"],
  expected: string,
  reason: string,
  fix: string,
): Finding {
  return {
    domain: "compiler",
    producer: "partModel.bind",
    kind,
    severity: "error",
    path: "",
    segments,
    sources: [],
    iterations: [],
    value,
    expected,
    reason,
    fix,
  };
}
