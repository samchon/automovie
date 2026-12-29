import { AutoMovieGeometryModel, AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IBoundPartReference } from "./IBoundPartReference";
import type { IBoundPartTree } from "./IBoundPartTree";
import type { IDroppedExports } from "./IDroppedExports";
import type { IPartGiven } from "./IPartGiven";
import type { IPartModelSource } from "./IPartModelSource";
import { dropAbsentUses } from "./dropAbsentUses";
import { resolvePartDraw } from "./resolvePartDraw";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];
type Units = Readonly<Record<string, AutoMovieModelUnit>>;
type When = IAutoMovieModelDeclaration.IOccurrence["when"];

interface IBoundUseResult {
  readonly use: IAutoMoviePartUse;
  readonly dropped?: IDroppedExports;
}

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
  enclosing?: {
    readonly values: Readonly<Record<string, number>>;
    readonly units: Readonly<Record<string, string>>;
  },
): IBoundPartTree {
  return bindTreeInternal(id, root, models, given, copy, new Set([id]), new Map(), enclosing);
}

function bindTreeInternal(
  id: string,
  root: IAutoMoviePartUse,
  models: IPartModelSource,
  given: IPartGiven | undefined,
  copy: IOccurrence["copy"] | undefined,
  activeRefs: ReadonlySet<string>,
  refDroppedCache: Map<string, IDroppedExports | undefined>,
  enclosing?: {
    readonly values: Readonly<Record<string, number>>;
    readonly units: Readonly<Record<string, string>>;
  },
): IBoundPartTree {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const told: Set<string> = new Set();
  const copies: Map<string, IAutoMoviePartUse> = new Map();
  const references: Map<string, IBoundPartReference> = new Map();
  const coursePaths: Set<string> = new Set();
  const boundResult: IBoundUseResult = bindUse({
    use: root,
    path: [id],
    at: ["root"],
    around: {
      values: enclosing ? extend(enclosing.values, given?.values ?? {}) : (given?.values ?? {}),
      units: enclosing ? extend(enclosing.units, given?.units ?? {}) : (given?.units ?? {}),
      choices: {},
      seed: () => undefined,
    },
    given,
    ...(copy && { copy }),
  });
  const bound: IAutoMoviePartUse = boundResult.use;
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
    ...(coursePaths.size > 0 && { coursePaths: [...coursePaths] }),
    ...(boundResult.dropped && { dropped: boundResult.dropped }),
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

  function holds(
    choices: Readonly<Record<string, string>>,
    when: When,
    place: Path,
  ): boolean {
    if (when === undefined) return true;
    return AutoMovieGeometryModel.holdsChoice(
      choices,
      when,
      (fault) => tell(errors, fault.finding("partModel.bind", place)),
    );
  }

  function bindUse(occurrence: IOccurrence): IBoundUseResult {
    const { use, path, at, around, copy } = occurrence;
    const target: IAutoMoviePartUse | null =
      use.part.type === "reference" ? models.resolve(use.part.id) : null;
    const stated: IStated = readStated(occurrence, target);
    const statedChoices = readStatedChoices(occurrence, target);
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
      const drawn = resolvePartDraw(use.draw, seed(), stated.values, statedChoices);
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
    const boundSlot: IAutoMoviePartSlot | undefined = bindSlot(use.slot, [...at, "slot"], {
      values: extend(around.values, values),
      units: extend(around.units, units),
    });
    const effectiveScale: number | undefined = readScale(occurrence);
    const preserved = {
      ...(use.location && { location: use.location }),
      ...(use.mirror && { mirror: use.mirror }),
      ...(use.share !== undefined && { share: use.share }),
      ...(copy === undefined && use.course && { course: use.course }),
      ...(boundSlot !== undefined && { slot: boundSlot }),
    };
    const { part } = use;
    if (part.type === "reference") {
      if (part.id === "")
        tell(errors, finding("range", [...at, "part", "id"], part.id,
          "A non-empty part-model identifier", "Referenced part-model id cannot be empty.",
          "Specify a registered part-model id."));
      const refGiven = target !== null
        ? giveTo(part.id, target, {
            values,
            units,
            choices: statedChoices,
            own,
            seed,
            scale: effectiveScale,
          })
        : undefined;
      references.set(JSON.stringify(path), {
        at: [...at, "part"],
        ...(refGiven ?? {}),
      });
      let refDropped: IDroppedExports | undefined;
      if (
        target !== null &&
        !activeRefs.has(part.id) &&
        !models.outline(part.id).cyclic &&
        mayDropExports(target)
      ) {
        if (models.dropped !== undefined) {
          refDropped = models.dropped(part.id, refGiven?.given);
        } else {
          const cacheKey: string = JSON.stringify([part.id, refGiven?.given ?? null]);
          if (refDroppedCache.has(cacheKey)) {
            refDropped = refDroppedCache.get(cacheKey);
          } else {
            const nextActive: Set<string> = new Set(activeRefs);
            nextActive.add(part.id);
            refDropped = bindTreeInternal(
              part.id,
              target,
              models,
              refGiven?.given,
              undefined,
              nextActive,
              refDroppedCache,
            ).dropped;
            refDroppedCache.set(cacheKey, refDropped);
          }
        }
      }
      const detail: IAutoMoviePartUse["detail"] = copy?.value.detail ?? use.detail ?? target?.detail;
      // Fold resolved reference scale into `referenceAt.given.scale` and strip `scale` on the
      // bound reference node so `resolveCompiled` caches once per `(id, scope, scale)` without
      // double-scaling; preserve raw `scale` fallback only when target resolution is unavailable.
      const fallbackScale = target === null && effectiveScale !== undefined
        ? { scale: effectiveScale }
        : {};
      return {
        use: { part, ...preserved, ...fallbackScale, ...(detail && { detail }) },
        ...(refDropped && { dropped: refDropped }),
      };
    }
    // Only the uses of an assembly read what stands around them.
    let bound: IAutoMoviePartUse["part"] = part;
    let dropped: IDroppedExports | undefined;
    if (part.type === "assembly") {
      const assembled = bindAssembly(part, path, [...at, "part"], {
        values: extend(around.values, values),
        units: extend(around.units, units),
        choices,
        seed,
      });
      bound = assembled.assembly;
      dropped = assembled.dropped;
    } else if (part.type === "leaf" || part.type === "frame" || part.type === "import") {
      const pruned = bindDirectPart(part, [...at, "part"], choices);
      bound = pruned.part;
      dropped = pruned.dropped;
    }
    const detail: IAutoMoviePartUse["detail"] = copy?.value.detail ?? use.detail;
    if (
      bound === part &&
      boundSlot === use.slot &&
      effectiveScale === use.scale &&
      use.draw === undefined &&
      use.choices === undefined &&
      Object.keys(values).length === 0 &&
      detail === use.detail &&
      (copy === undefined || use.course === undefined)
    )
      return { use, ...(dropped && { dropped }) };
    return {
      use: {
        part: bound,
        ...preserved,
        ...(effectiveScale !== undefined && { scale: effectiveScale }),
        ...(detail && { detail }),
        values,
        draw: { family: use.draw?.family ?? "", units },
      },
      ...(dropped && { dropped }),
    };
  }

  /** Evaluate any numeric expressions inside `use.slot.demand.maxSize` against bound quantities. */
  function bindSlot(
    slot: IAutoMoviePartSlot | undefined,
    at: Path,
    scope: { readonly values: Readonly<Record<string, number>>; readonly units: Readonly<Record<string, string>> },
  ): IAutoMoviePartSlot | undefined {
    const maxSize = slot?.demand?.maxSize;
    if (maxSize === undefined) return slot;
    let changed: boolean = false;
    const boundMax: Record<"x" | "y" | "z", number | undefined> = { x: undefined, y: undefined, z: undefined };
    for (const axis of ["x", "y", "z"] as const) {
      const raw = maxSize[axis];
      if (raw === undefined) continue;
      if (typeof raw === "number") {
        boundMax[axis] = raw;
        continue;
      }
      changed = true;
      const evaluated = AutoMovieGeometryModel.evaluatePartExpression(
        raw,
        scope.values,
        scope.units,
        "m",
      );
      if (evaluated.success) {
        boundMax[axis] = evaluated.value;
      } else {
        for (const error of evaluated.errors)
          tell(errors, { ...error, segments: [...at, "demand", "maxSize", axis, ...error.segments] });
      }
    }
    if (!changed) return slot;
    const nextMax: IAutoMoviePartSlot.IMaxSize = {
      ...(boundMax.x !== undefined && { x: boundMax.x }),
      ...(boundMax.y !== undefined && { y: boundMax.y }),
      ...(boundMax.z !== undefined && { z: boundMax.z }),
    };
    return {
      ...slot,
      demand: {
        ...slot!.demand,
        maxSize: nextMax,
      },
    };
  }

  /** Prune `when`-gated ports and sites directly declared on a leaf, frame or import. */
  function bindDirectPart<Part extends IAutoMoviePartLeaf | IAutoMoviePartFrameOnly | IAutoMoviePartImport>(
    part: Part,
    at: Path,
    choices: Readonly<Record<string, string>>,
  ): { readonly part: Part; readonly dropped?: IDroppedExports } {
    const ports = pruneConditionalMap(part.ports, [...at, "ports"], choices);
    const sites = part.sites ? pruneConditionalMap(part.sites, [...at, "sites"], choices) : undefined;
    const dropped = toDroppedExports({
      ports: ports.dropped,
      sites: sites?.dropped,
    });
    if (!ports.changed && !sites?.changed) return { part };
    return {
      part: {
        ...part,
        ...(ports.changed && { ports: ports.entries }),
        ...(sites?.changed && { sites: sites.entries }),
      },
      ...(dropped && { dropped }),
    };
  }

  /** Filter one keyed record by `when` without touching entries that declare no `when`. */
  function pruneConditionalMap<Entry extends { readonly when?: When }>(
    rows: Readonly<Record<string, Entry>>,
    at: Path,
    choices: Readonly<Record<string, string>>,
  ): {
    readonly entries: Readonly<Record<string, Entry>>;
    readonly dropped: ReadonlySet<string>;
    readonly changed: boolean;
  } {
    let anyWhen: boolean = false;
    for (const entry of Object.values(rows)) {
      if (entry.when !== undefined) {
        anyWhen = true;
        break;
      }
    }
    if (!anyWhen) return { entries: rows, dropped: EMPTY_SET, changed: false };
    const entries: Record<string, Entry> = {};
    const dropped: Set<string> = new Set();
    for (const [key, entry] of Object.entries(rows)) {
      if (entry.when === undefined) {
        setOwnValue(entries, key, entry);
        continue;
      }
      if (!holds(choices, entry.when, [...at, key])) {
        dropped.add(key);
        continue;
      }
      setOwnValue(entries, key, stripWhen(entry));
    }
    return { entries, dropped, changed: true };
  }

  /** Filter one array by `when` without copying when no item declares `when`. */
  function pruneConditionalList<Entry extends { readonly when?: When }>(
    rows: readonly Entry[] | undefined,
    at: Path,
    choices: Readonly<Record<string, string>>,
  ): { readonly entries: readonly Entry[] | undefined; readonly changed: boolean } {
    if (rows === undefined) return { entries: undefined, changed: false };
    let anyWhen: boolean = false;
    for (const entry of rows) {
      if (entry.when !== undefined) {
        anyWhen = true;
        break;
      }
    }
    if (!anyWhen) return { entries: rows, changed: false };
    const entries: Entry[] = [];
    for (let i: number = 0; i < rows.length; ++i) {
      const entry = rows[i]!;
      if (entry.when === undefined) {
        entries.push(entry);
        continue;
      }
      if (holds(choices, entry.when, [...at, i]))
        entries.push(stripWhen(entry));
    }
    return { entries, changed: true };
  }

  /** What an occurrence gives to a registered model, or nothing where the model stands as declared. */
  function giveTo(
    model: string,
    target: IAutoMoviePartUse,
    { values, units, choices, own, seed, scale }: {
      readonly values: Readonly<Record<string, number>>;
      readonly units: Units;
      readonly choices: Readonly<Record<string, string>>;
      readonly own: number | undefined;
      readonly seed: () => number | undefined;
      readonly scale: number | undefined;
    },
  ): Pick<IBoundPartReference, "given"> {
    const { cyclic, draws } = models.outline(model);
    // What contains itself is told by whoever compiles it, and has no sizes to give on.
    if (cyclic) return {};
    const seeded: boolean = target.seed !== undefined || target.draw?.seed !== undefined;
    const lent: number | undefined = !draws ? undefined : seeded ? own : seed();
    const hasChoices: boolean = Object.keys(choices).length > 0;
    if (Object.keys(values).length === 0 && !hasChoices && lent === undefined && scale === undefined)
      return {};
    return {
      given: {
        values,
        units,
        ...(hasChoices && { choices }),
        ...(lent !== undefined && { seed: lent }),
        ...(scale !== undefined && { scale }),
      },
    };
  }

  /** Validate and combine `given.scale` with `use.scale`, rejecting nonpositive or nonfinite factors. */
  function readScale({ use, at, given }: IOccurrence): number | undefined {
    let ownScale: number | undefined;
    if (use.scale !== undefined) {
      if (typeof use.scale === "number" && Number.isFinite(use.scale) && use.scale > 0) {
        ownScale = use.scale === 1 ? undefined : use.scale;
      } else {
        tell(
          errors,
          finding(
            "range",
            [...at, "scale"],
            use.scale,
            "A positive finite scale factor",
            `Uniform scale factor ${use.scale} must be finite and greater than 0.`,
            "Supply a positive finite number for scale, or omit it for 1.",
          ),
        );
      }
    }
    const givenScale: number | undefined =
      given?.scale !== undefined && Number.isFinite(given.scale) && given.scale > 0
        ? given.scale
        : undefined;
    if (givenScale === undefined && ownScale === undefined) return undefined;
    const product: number = (givenScale ?? 1) * (ownScale ?? 1);
    if (!Number.isFinite(product) || product <= 0) {
      tell(
        errors,
        finding(
          "range",
          [...at, "scale"],
          use.scale ?? given?.scale ?? product,
          "A positive finite combined scale factor",
          `Combined uniform scale factor ${product} overflows or is not positive.`,
          "Use nested scale factors whose product stays positive and finite.",
        ),
      );
      return undefined;
    }
    return product === 1 ? undefined : product;
  }

  /**
   * Collect and validate explicit named choice selections stated on a use, its keyed copy,
   * or forwarded via `given.choices`, reporting unknown axes or options at the exact use path
   * with the available published names.
   */
  function readStatedChoices(
    { use, copy, at, given }: IOccurrence,
    target: IAutoMoviePartUse | null,
  ): Readonly<Record<string, string>> {
    const raw: Record<string, { readonly value: string; readonly place: Path | null }> = {};
    const record = (
      from: Readonly<Record<string, string>> | undefined,
      place: Path | null,
    ): void => {
      if (!from) return;
      for (const [axis, option] of Object.entries(from)) {
        raw[axis] = { value: option, place: place === null ? null : [...place, axis] };
      }
    };
    record(use.choices, [...at, "choices"]);
    if (copy !== undefined) record(copy.value.choices, [...copy.at, "choices"]);
    record(given?.choices, null);
    const axisKeys: string[] = Object.keys(raw).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    if (axisKeys.length === 0) return EMPTY_CHOICES;

    // Gather declared choice axes on this use's draw and (for references) the registered part's root draw.
    const declaredAxes = new Map<string, Set<string>>();
    const collectAxes = (
      choices: Readonly<Record<string, IAutoMovieModelChoice<string, string>>> | undefined,
    ): void => {
      if (!choices) return;
      for (const [axis, choice] of Object.entries(choices)) {
        let opts = declaredAxes.get(axis);
        if (!opts) declaredAxes.set(axis, (opts = new Set()));
        for (const [optName, opt] of Object.entries(choice.options)) {
          opts.add(optName);
          if (opt.choices !== undefined) collectAxes(opt.choices);
        }
      }
    };
    collectAxes(use.draw?.choices);
    if (target !== null) collectAxes(target.draw?.choices);
    const availableAxes: readonly string[] = [...declaredAxes.keys()].sort((a, b) =>
      a < b ? -1 : a > b ? 1 : 0,
    );

    const validated: Record<string, string> = {};
    for (const axis of axisKeys) {
      const entry = raw[axis]!;
      const allowedOptions = declaredAxes.get(axis);
      if (allowedOptions === undefined) {
        if (entry.place !== null) {
          const listed: string = availableAxes.length > 0 ? availableAxes.join(", ") : "none";
          tell(errors, {
            ...finding(
              "reference",
              entry.place,
              axis,
              "A published choice axis of the part",
              `Unknown choice "${axis}". Published choices: ${listed}.`,
              "Select one of the choice axes published by the part.",
            ),
            feasible: { kind: "alternatives", values: availableAxes },
          });
        }
        continue;
      }
      if (!allowedOptions.has(entry.value)) {
        if (entry.place !== null) {
          const availableOptions: readonly string[] = [...allowedOptions].sort((a, b) =>
            a < b ? -1 : a > b ? 1 : 0,
          );
          tell(errors, {
            ...finding(
              "reference",
              entry.place,
              entry.value,
              `An option of choice "${axis}"`,
              `Unknown option "${entry.value}" for choice "${axis}". Available options: ${availableOptions.join(", ")}.`,
              `Choose one of ${availableOptions.join(", ")} for "${axis}".`,
            ),
            feasible: { kind: "alternatives", values: availableOptions },
          });
        }
        continue;
      }
      validated[axis] = entry.value;
    }
    return validated;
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
    declared: IAutoMoviePartAssembly,
    path: readonly string[],
    at: Path,
    around: IAround,
  ): { readonly assembly: IAutoMoviePartAssembly; readonly dropped?: IDroppedExports } {
    const droppedJoints: Set<string> = new Set();
    const droppedSites: Set<string> = new Set();
    const droppedChannels: Set<string> = new Set();
    const droppedShares: Set<string> = new Set();
    const droppedEnds: Set<string> = new Set();
    const droppedLoose: Set<string> = new Set();
    const droppedLines: Set<string> = new Set();
    const droppedLights: Set<string> = new Set();
    const droppedExportPorts: Set<string> = new Set();
    const droppedExportControls: Set<string> = new Set();
    const droppedExportBoundaries: Set<string> = new Set();
    const droppedExportBands: Set<string> = new Set();

    // Evaluate entry `when` guards on the base assembly BEFORE merging variants so a disabled
    // base entry never collides with an active variant entry of the same name.
    const baseJoins = pruneConditionalMap(declared.joins, [...at, "joins"], around.choices);
    for (const name of baseJoins.dropped)
      if (declared.joins[name]?.type !== "fixed") droppedJoints.add(name);
    const basePorts = declared.ports && pruneConditionalMap(declared.ports, [...at, "ports"], around.choices);
    if (basePorts) for (const name of basePorts.dropped) droppedExportPorts.add(name);
    const baseSites = declared.sites && pruneConditionalMap(declared.sites, [...at, "sites"], around.choices);
    if (baseSites) for (const name of baseSites.dropped) droppedSites.add(name);
    const baseBoundaries = declared.boundaries && pruneConditionalMap(declared.boundaries, [...at, "boundaries"], around.choices);
    if (baseBoundaries) for (const name of baseBoundaries.dropped) droppedExportBoundaries.add(name);
    const baseControls = declared.controls && pruneConditionalMap(declared.controls, [...at, "controls"], around.choices);
    if (baseControls) for (const name of baseControls.dropped) droppedExportControls.add(name);
    const baseBands = declared.bands && pruneConditionalMap(declared.bands, [...at, "bands"], around.choices);
    if (baseBands) for (const name of baseBands.dropped) droppedExportBands.add(name);
    const baseWebs = declared.webs && pruneConditionalMap(declared.webs, [...at, "webs"], around.choices);
    const baseLines = declared.lines && pruneConditionalMap(declared.lines, [...at, "lines"], around.choices);
    if (baseLines) for (const name of baseLines.dropped) droppedLines.add(name);
    const baseLights = declared.lights && pruneConditionalMap(declared.lights, [...at, "lights"], around.choices);
    if (baseLights) for (const name of baseLights.dropped) droppedLights.add(name);
    const baseSeams = pruneConditionalList(declared.seams, [...at, "seams"], around.choices);
    const baseGuides = pruneConditionalList(declared.guides, [...at, "guides"], around.choices);
    const baseOutputs = pruneConditionalList(declared.outputs, [...at, "outputs"], around.choices);
    const baseFragments = pruneConditionalList(declared.fragments, [...at, "fragments"], around.choices);

    const anyBaseClauseChanged: boolean =
      baseJoins.changed ||
      Boolean(basePorts?.changed) ||
      Boolean(baseSites?.changed) ||
      Boolean(baseBoundaries?.changed) ||
      Boolean(baseControls?.changed) ||
      Boolean(baseBands?.changed) ||
      Boolean(baseWebs?.changed) ||
      Boolean(baseLines?.changed) ||
      Boolean(baseLights?.changed) ||
      baseSeams.changed ||
      baseGuides.changed ||
      baseOutputs.changed ||
      baseFragments.changed;

    let assembly: IAutoMoviePartAssembly = anyBaseClauseChanged
      ? {
          ...declared,
          joins: baseJoins.entries,
          ...(basePorts && { ports: basePorts.entries }),
          ...(baseSites && { sites: baseSites.entries }),
          ...(baseBoundaries && { boundaries: baseBoundaries.entries }),
          ...(baseControls && { controls: baseControls.entries }),
          ...(baseBands && { bands: baseBands.entries }),
          ...(baseWebs && { webs: baseWebs.entries }),
          ...(baseLines && { lines: baseLines.entries }),
          ...(baseLights && { lights: baseLights.entries }),
          ...(baseSeams.entries !== undefined && { seams: baseSeams.entries }),
          ...(baseGuides.entries !== undefined && { guides: baseGuides.entries }),
          ...(baseOutputs.entries !== undefined && { outputs: baseOutputs.entries }),
          ...(baseFragments.entries !== undefined && { fragments: baseFragments.entries }),
        }
      : declared;
    let changed: boolean = anyBaseClauseChanged;

    if (assembly.variants !== undefined) {
      changed = true;
      const { variants, ...baseAssembly } = assembly;
      assembly = mergeVariants(
        baseAssembly,
        variants,
        at,
        around.choices,
        {
          droppedJoints,
          droppedSites,
          droppedChannels,
          droppedShares,
          droppedEnds,
          droppedLoose,
          droppedLines,
          droppedLights,
          droppedExportPorts,
          droppedExportControls,
          droppedExportBoundaries,
          droppedExportBands,
        },
      );
    }

    const uses: Record<string, IAutoMoviePartUse> = {};
    const absent: Set<string> = new Set();
    const childPorts: Map<string, ReadonlySet<string>> = new Map();
    const childSites: Map<string, ReadonlySet<string>> = new Map();
    const childControls: Map<string, ReadonlySet<string>> = new Map();
    const childBoundaries: Map<string, ReadonlySet<string>> = new Map();
    const childBands: Map<string, ReadonlySet<string>> = new Map();
    const childCopyPorts: Map<string, ReadonlyMap<string, ReadonlySet<string>>> = new Map();
    const childCopySites: Map<string, ReadonlyMap<string, ReadonlySet<string>>> = new Map();
    const childCopyControls: Map<string, ReadonlyMap<string, ReadonlySet<string>>> = new Map();
    const childCopyBoundaries: Map<string, ReadonlyMap<string, ReadonlySet<string>>> = new Map();
    const childCopyBands: Map<string, ReadonlyMap<string, ReadonlySet<string>>> = new Map();
    const pendingCopyFrames: { readonly name: string; readonly key: string; readonly place: Path }[] = [];
    for (const [name, use] of Object.entries(assembly.uses)) {
      const place: Path = [...at, "uses", name];
      const stands: boolean = holds(around.choices, use.when, place);
      // A course beside copies is still a conflict for the assembler to report.
      if (!stands || (use.copies?.length === 0 && use.course === undefined)) {
        absent.add(name);
        continue;
      }
      if (use.copies === undefined) {
        const bound = bindUse({ use, path: [...path, name], at: place, around });
        changed ||= bound.use !== use;
        setOwn(uses, name, bound.use);
        if (bound.dropped?.ports?.length) childPorts.set(name, new Set(bound.dropped.ports));
        if (bound.dropped?.sites?.length) childSites.set(name, new Set(bound.dropped.sites));
        if (bound.dropped?.controls?.length) childControls.set(name, new Set(bound.dropped.controls));
        if (bound.dropped?.boundaries?.length) childBoundaries.set(name, new Set(bound.dropped.boundaries));
        if (bound.dropped?.bands?.length) childBands.set(name, new Set(bound.dropped.bands));
      } else {
        const bound = bindCopies(name, use, use.copies, path, place, around, pendingCopyFrames);
        changed ||= bound.use !== use;
        setOwn(uses, name, bound.use);
        if (bound.copyDropped && bound.copyDropped.size > 0) {
          const perPorts: Map<string, ReadonlySet<string>> = new Map();
          const perSites: Map<string, ReadonlySet<string>> = new Map();
          const perControls: Map<string, ReadonlySet<string>> = new Map();
          const perBoundaries: Map<string, ReadonlySet<string>> = new Map();
          const perBands: Map<string, ReadonlySet<string>> = new Map();
          for (const [copyKey, d] of bound.copyDropped) {
            if (d.ports?.length) perPorts.set(copyKey, new Set(d.ports));
            if (d.sites?.length) perSites.set(copyKey, new Set(d.sites));
            if (d.controls?.length) perControls.set(copyKey, new Set(d.controls));
            if (d.boundaries?.length) perBoundaries.set(copyKey, new Set(d.boundaries));
            if (d.bands?.length) perBands.set(copyKey, new Set(d.bands));
          }
          if (perPorts.size > 0) childCopyPorts.set(name, perPorts);
          if (perSites.size > 0) childCopySites.set(name, perSites);
          if (perControls.size > 0) childCopyControls.set(name, perControls);
          if (perBoundaries.size > 0) childCopyBoundaries.set(name, perBoundaries);
          if (perBands.size > 0) childCopyBands.set(name, perBands);
          const totalCopies: number = bound.use.copies?.length ?? 0;
          if (totalCopies > 0) {
            const allDroppedPorts = intersectDropped(perPorts, totalCopies);
            const allDroppedSites = intersectDropped(perSites, totalCopies);
            const allDroppedControls = intersectDropped(perControls, totalCopies);
            const allDroppedBoundaries = intersectDropped(perBoundaries, totalCopies);
            const allDroppedBands = intersectDropped(perBands, totalCopies);
            if (allDroppedPorts.size > 0) childPorts.set(name, allDroppedPorts);
            if (allDroppedSites.size > 0) childSites.set(name, allDroppedSites);
            if (allDroppedControls.size > 0) childControls.set(name, allDroppedControls);
            if (allDroppedBoundaries.size > 0) childBoundaries.set(name, allDroppedBoundaries);
            if (allDroppedBands.size > 0) childBands.set(name, allDroppedBands);
          }
        }
      }
    }

    const needsDrop: boolean =
      absent.size > 0 ||
      droppedJoints.size > 0 ||
      droppedSites.size > 0 ||
      droppedExportControls.size > 0 ||
      droppedChannels.size > 0 ||
      droppedShares.size > 0 ||
      droppedEnds.size > 0 ||
      droppedLoose.size > 0 ||
      droppedLines.size > 0 ||
      droppedLights.size > 0 ||
      childPorts.size > 0 ||
      childSites.size > 0 ||
      childControls.size > 0 ||
      childBoundaries.size > 0 ||
      childBands.size > 0 ||
      childCopyPorts.size > 0 ||
      childCopySites.size > 0 ||
      childCopyControls.size > 0 ||
      childCopyBoundaries.size > 0 ||
      childCopyBands.size > 0;

    const updated: IAutoMoviePartAssembly = changed || needsDrop ? { ...assembly, uses } : assembly;
    const finalAssembly: IAutoMoviePartAssembly = needsDrop
      ? dropAbsentUses(updated, {
          uses: absent,
          joints: droppedJoints,
          sites: droppedSites,
          ...(droppedExportControls.size > 0 && { controls: droppedExportControls }),
          channels: droppedChannels,
          ...(droppedShares.size > 0 && { shares: droppedShares }),
          ...(droppedEnds.size > 0 && { ends: droppedEnds }),
          ...(droppedLoose.size > 0 && { loose: droppedLoose }),
          lines: droppedLines,
          lights: droppedLights,
          ...(childPorts.size > 0 && { childPorts }),
          ...(childSites.size > 0 && { childSites }),
          ...(childControls.size > 0 && { childControls }),
          ...(childBoundaries.size > 0 && { childBoundaries }),
          ...(childBands.size > 0 && { childBands }),
          ...(childCopyPorts.size > 0 && { childCopyPorts }),
          ...(childCopySites.size > 0 && { childCopySites }),
          ...(childCopyControls.size > 0 && { childCopyControls }),
          ...(childCopyBoundaries.size > 0 && { childCopyBoundaries }),
          ...(childCopyBands.size > 0 && { childCopyBands }),
        })
      : updated;

    // Check keyed copy frames against ONLY surviving joins (after entry guards and child-omission pruning).
    if (pendingCopyFrames.length > 0) {
      const survivingJoined = joinedCopies(finalAssembly);
      for (const { name, key, place } of pendingCopyFrames) {
        const keys = survivingJoined.get(name);
        if (keys?.has(undefined) || keys?.has(key))
          tell(errors, finding("conflict", [...place, "frame"], key, "Either a copy frame or a structural join, not both",
            `Copy "${key}" of "${name}" specifies both a copy frame and a structural join.`,
            "Remove the copy frame or disconnect the structural join for this occurrence."));
      }
    }

    // Collect every export that was declared on this assembly (or an inactive variant) and omitted,
    // subtracting any surviving live replacement before publishing to enclosing parents.
    const exportPorts: Set<string> = new Set(droppedExportPorts);
    if (updated.ports) {
      for (const name of Object.keys(updated.ports))
        if (!finalAssembly.ports || !Object.hasOwn(finalAssembly.ports, name)) exportPorts.add(name);
    }
    for (const name of Object.keys(finalAssembly.ports ?? {})) exportPorts.delete(name);

    const exportSites: Set<string> = new Set(droppedSites);
    if (updated.sites) {
      for (const name of Object.keys(updated.sites))
        if (!finalAssembly.sites || !Object.hasOwn(finalAssembly.sites, name)) exportSites.add(name);
    }
    for (const name of Object.keys(finalAssembly.sites ?? {})) exportSites.delete(name);

    const exportControls: Set<string> = new Set(droppedExportControls);
    if (updated.controls) {
      for (const name of Object.keys(updated.controls))
        if (!finalAssembly.controls || !Object.hasOwn(finalAssembly.controls, name)) exportControls.add(name);
    }
    for (const name of Object.keys(finalAssembly.controls ?? {})) exportControls.delete(name);

    const exportBoundaries: Set<string> = new Set(droppedExportBoundaries);
    if (updated.boundaries) {
      for (const name of Object.keys(updated.boundaries))
        if (!finalAssembly.boundaries || !Object.hasOwn(finalAssembly.boundaries, name)) exportBoundaries.add(name);
    }
    for (const name of Object.keys(finalAssembly.boundaries ?? {})) exportBoundaries.delete(name);

    const exportBands: Set<string> = new Set(droppedExportBands);
    if (updated.bands) {
      for (const name of Object.keys(updated.bands))
        if (!finalAssembly.bands || !Object.hasOwn(finalAssembly.bands, name)) exportBands.add(name);
    }
    for (const name of Object.keys(finalAssembly.bands ?? {})) exportBands.delete(name);

    const dropped = toDroppedExports({
      ports: exportPorts,
      sites: exportSites,
      controls: exportControls,
      boundaries: exportBoundaries,
      bands: exportBands,
    });

    return {
      assembly: finalAssembly,
      ...(dropped && { dropped }),
    };
  }

  /** Merge active choice-gated variants into an already-guarded base assembly and record omitted identifiers. */
  function mergeVariants(
    base: Omit<IAutoMoviePartAssembly, "variants">,
    variants: readonly IAutoMoviePartAssembly.IVariant[],
    at: Path,
    choices: Readonly<Record<string, string>>,
    dropped: {
      readonly droppedJoints: Set<string>;
      readonly droppedSites: Set<string>;
      readonly droppedChannels: Set<string>;
      readonly droppedShares: Set<string>;
      readonly droppedEnds: Set<string>;
      readonly droppedLoose: Set<string>;
      readonly droppedLines: Set<string>;
      readonly droppedLights: Set<string>;
      readonly droppedExportPorts: Set<string>;
      readonly droppedExportControls: Set<string>;
      readonly droppedExportBoundaries: Set<string>;
      readonly droppedExportBands: Set<string>;
    },
  ): IAutoMoviePartAssembly {
    let baseId: string = base.base;
    let baseVariantIndex: number | undefined;
    let balance: IAutoMoviePartAssembly["balance"] = base.balance;
    let balanceVariantIndex: number | undefined;
    let joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = { ...base.joins };
    let ports = base.ports ? { ...base.ports } : undefined;
    let controls = base.controls ? { ...base.controls } : undefined;
    let sites = base.sites ? { ...base.sites } : undefined;
    let boundaries = base.boundaries ? { ...base.boundaries } : undefined;
    let bands = base.bands ? { ...base.bands } : undefined;
    let webs = base.webs ? { ...base.webs } : undefined;
    let lines = base.lines ? { ...base.lines } : undefined;
    let lights = base.lights ? { ...base.lights } : undefined;
    let seams = base.seams ? [...base.seams] : undefined;
    let guides = base.guides ? [...base.guides] : undefined;
    let outputs = base.outputs ? [...base.outputs] : undefined;
    let fragments = base.fragments ? [...base.fragments] : undefined;
    let rig: IAutoMovieModelRig | undefined = base.rig ? { ...(base.rig as IAutoMovieModelRig) } : undefined;

    function mergeGuardedMap<Value extends { readonly when?: When }>(
      target: Record<string, Value> | undefined,
      source: Readonly<Record<string, Value>> | undefined,
      field: string,
      variantPlace: Path,
      onDropped?: (key: string, value: Value) => void,
    ): Record<string, Value> | undefined {
      if (source === undefined) return target;
      const pruned = pruneConditionalMap(source, [...variantPlace, field], choices);
      if (onDropped) {
        for (const key of pruned.dropped) onDropped(key, source[key]!);
      }
      const out: Record<string, Value> = target ?? {};
      for (const [key, value] of Object.entries(pruned.entries)) {
        if (Object.hasOwn(out, key)) {
          tell(errors, finding("conflict", [...variantPlace, field, key], key,
            `Unique ${field} key across base assembly and active variants`,
            `Duplicate ${field} entry "${key}" from active assembly variant.`,
            `Ensure only one active variant or the base assembly declares "${key}".`));
          continue;
        }
        setOwnValue(out, key, value);
      }
      return out;
    }

    for (let index: number = 0; index < variants.length; ++index) {
      const variant = variants[index]!;
      const variantPlace: Path = [...at, "variants", index];
      if (!holds(choices, variant.when, variantPlace)) {
        for (const [name, join] of Object.entries(variant.joins ?? {}))
          if (join.type !== "fixed") dropped.droppedJoints.add(name);
        for (const name of Object.keys(variant.ports ?? {})) dropped.droppedExportPorts.add(name);
        for (const name of Object.keys(variant.sites ?? {})) dropped.droppedSites.add(name);
        for (const name of Object.keys(variant.controls ?? {})) dropped.droppedExportControls.add(name);
        for (const name of Object.keys(variant.boundaries ?? {})) dropped.droppedExportBoundaries.add(name);
        for (const name of Object.keys(variant.bands ?? {})) dropped.droppedExportBands.add(name);
        for (const name of Object.keys(variant.lines ?? {})) dropped.droppedLines.add(name);
        for (const name of Object.keys(variant.lights ?? {})) dropped.droppedLights.add(name);
        const variantRig = variant.rig as IAutoMovieModelRig | undefined;
        if (variantRig !== undefined) {
          for (const channel of variantRig.channels ?? []) dropped.droppedChannels.add(channel.id);
          for (const share of variantRig.shares ?? []) dropped.droppedShares.add(share.id);
          for (const end of variantRig.ends ?? []) dropped.droppedEnds.add(end.id);
          for (const loose of variantRig.loose ?? []) dropped.droppedLoose.add(loose.id);
        }
        continue;
      }
      if (variant.base !== undefined) {
        if (baseVariantIndex !== undefined) {
          tell(errors, finding("conflict", [...variantPlace, "base"], variant.base,
            "At most one active variant overriding assembly base",
            `Active variant ${index} sets base "${variant.base}" while variant ${baseVariantIndex} already set "${baseId}".`,
            "Make the variant conditions mutually exclusive."));
        } else {
          baseId = variant.base;
          baseVariantIndex = index;
        }
      }
      if (variant.balance !== undefined) {
        if (balanceVariantIndex !== undefined || base.balance !== undefined) {
          tell(errors, finding("conflict", [...variantPlace, "balance"], variant.balance.at.use,
            "At most one active balance declaration across base assembly and active variants",
            `Active variant ${index} sets balance while another balance declaration is already active.`,
            "Make the variant conditions mutually exclusive."));
        } else {
          balance = variant.balance;
          balanceVariantIndex = index;
        }
      }
      joins = mergeGuardedMap(joins, variant.joins, "joins", variantPlace, (key, join) => {
        if (join.type !== "fixed") dropped.droppedJoints.add(key);
      })!;
      ports = mergeGuardedMap(ports, variant.ports, "ports", variantPlace, (key) => dropped.droppedExportPorts.add(key));
      controls = mergeGuardedMap(controls, variant.controls, "controls", variantPlace, (key) => dropped.droppedExportControls.add(key));
      sites = mergeGuardedMap(sites, variant.sites, "sites", variantPlace, (key) => dropped.droppedSites.add(key));
      boundaries = mergeGuardedMap(boundaries, variant.boundaries, "boundaries", variantPlace, (key) => dropped.droppedExportBoundaries.add(key));
      bands = mergeGuardedMap(bands, variant.bands, "bands", variantPlace, (key) => dropped.droppedExportBands.add(key));
      webs = mergeGuardedMap(webs, variant.webs, "webs", variantPlace);
      lines = mergeGuardedMap(lines, variant.lines, "lines", variantPlace, (key) => dropped.droppedLines.add(key));
      lights = mergeGuardedMap(lights, variant.lights, "lights", variantPlace, (key) => dropped.droppedLights.add(key));
      const vSeams = pruneConditionalList(variant.seams, [...variantPlace, "seams"], choices).entries;
      if (vSeams?.length) seams = [...(seams ?? []), ...vSeams];
      const vGuides = pruneConditionalList(variant.guides, [...variantPlace, "guides"], choices).entries;
      if (vGuides?.length) guides = [...(guides ?? []), ...vGuides];
      const vOutputs = pruneConditionalList(variant.outputs, [...variantPlace, "outputs"], choices).entries;
      if (vOutputs?.length) outputs = [...(outputs ?? []), ...vOutputs];
      const vFragments = pruneConditionalList(variant.fragments, [...variantPlace, "fragments"], choices).entries;
      if (vFragments?.length) fragments = [...(fragments ?? []), ...vFragments];
      if (variant.rig !== undefined)
        rig = mergeRig(rig, variant.rig as IAutoMovieModelRig, variantPlace);
    }

    return {
      ...base,
      base: baseId,
      ...(balance !== undefined && { balance }),
      joins,
      ...(ports && { ports }),
      ...(controls && { controls }),
      ...(sites && { sites }),
      ...(boundaries && { boundaries }),
      ...(bands && { bands }),
      ...(webs && { webs }),
      ...(lines && { lines }),
      ...(lights && { lights }),
      ...(seams && { seams }),
      ...(guides && { guides }),
      ...(outputs && { outputs }),
      ...(fragments && { fragments }),
      ...(rig && { rig: rig as IAutoMovieModelDeclaration.IBind<IAutoMovieModelRig, string> }),
    };
  }

  function mergeRig(
    target: IAutoMovieModelRig | undefined,
    source: IAutoMovieModelRig,
    variantPlace: Path,
  ): IAutoMovieModelRig {
    if (target === undefined) return { ...source };
    if (target.root !== undefined && source.root !== undefined) {
      tell(errors, finding("conflict", [...variantPlace, "rig", "root"], source.root,
        "At most one rig root across base assembly and active variants",
        `Active variant sets rig root "${source.root}" while "${target.root}" is already set.`,
        "Make the variant conditions mutually exclusive."));
    }
    return {
      ...target,
      ...(target.root === undefined && source.root !== undefined && { root: source.root }),
      ...(joinLists(target.shares, source.shares) && { shares: joinLists(target.shares, source.shares) }),
      ...(joinLists(target.channels, source.channels) && { channels: joinLists(target.channels, source.channels) }),
      ...(joinLists(target.carriers, source.carriers) && { carriers: joinLists(target.carriers, source.carriers) }),
      ...(joinLists(target.symmetries, source.symmetries) && { symmetries: joinLists(target.symmetries, source.symmetries) }),
      ...(joinLists(target.habits, source.habits) && { habits: joinLists(target.habits, source.habits) }),
      ...(joinLists(target.materials, source.materials) && { materials: joinLists(target.materials, source.materials) }),
      ...(joinLists(target.loose, source.loose) && { loose: joinLists(target.loose, source.loose) }),
      ...(joinLists(target.relations, source.relations) && { relations: joinLists(target.relations, source.relations) }),
      ...(joinLists(target.landmarks, source.landmarks) && { landmarks: joinLists(target.landmarks, source.landmarks) }),
      ...(joinLists(target.sounds, source.sounds) && { sounds: joinLists(target.sounds, source.sounds) }),
      ...(joinLists(target.couplings, source.couplings) && { couplings: joinLists(target.couplings, source.couplings) }),
      ...(joinLists(target.coordinates, source.coordinates) && { coordinates: joinLists(target.coordinates, source.coordinates) }),
      ...(joinLists(target.sites, source.sites) && { sites: joinLists(target.sites, source.sites) }),
      ...(joinLists(target.ends, source.ends) && { ends: joinLists(target.ends, source.ends) }),
    };
  }

  /** Bind keyed copies and record any frame declarations to validate against surviving joins. */
  function bindCopies(
    name: string,
    use: IAutoMoviePartUse,
    rows: readonly IAutoMoviePartCopy[],
    path: readonly string[],
    at: Path,
    around: IAround,
    pendingCopyFrames: { readonly name: string; readonly key: string; readonly place: Path }[],
  ): { readonly use: IAutoMoviePartUse; readonly copyDropped?: ReadonlyMap<string, IDroppedExports> } {
    const first: Map<string, number> = new Map();
    const own: IAutoMoviePartCopy[] = [];
    const copyDropped: Map<string, IDroppedExports> = new Map();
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
      if (copy.frame !== undefined)
        pendingCopyFrames.push({ name, key: copy.key, place });
      // The assembler names a copy so.
      const below: readonly string[] = [...path, `${name}[${copy.key}]`];
      const boundCopy: IBoundUseResult = bindUse({ use, path: below, at, around, copy: { value: copy, at: place } });
      copies.set(JSON.stringify(below), boundCopy.use);
      if (boundCopy.dropped) copyDropped.set(copy.key, boundCopy.dropped);
      const { key, frame, detail } = copy;
      own.push({ key, ...(frame && { frame }), ...(detail && { detail }) });
    }
    const validContainerScale: number | undefined =
      use.scale !== undefined &&
      typeof use.scale === "number" &&
      Number.isFinite(use.scale) &&
      use.scale > 0 &&
      use.scale !== 1
        ? use.scale
        : undefined;
    return {
      use: {
        part: use.part,
        ...(use.location && { location: use.location }),
        ...(use.mirror && { mirror: use.mirror }),
        ...(use.share !== undefined && { share: use.share }),
        ...(use.part.type !== "reference" && validContainerScale !== undefined && { scale: validContainerScale }),
        ...(use.course && { course: use.course }),
        copies: own,
      },
      ...(copyDropped.size > 0 && { copyDropped }),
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

const EMPTY_SET: ReadonlySet<string> = new Set();

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function toDroppedExports(sets: {
  readonly ports?: ReadonlySet<string>;
  readonly sites?: ReadonlySet<string>;
  readonly controls?: ReadonlySet<string>;
  readonly boundaries?: ReadonlySet<string>;
  readonly bands?: ReadonlySet<string>;
}): IDroppedExports | undefined {
  const ports = sets.ports && sets.ports.size > 0 ? [...sets.ports].sort(compareText) : undefined;
  const sites = sets.sites && sets.sites.size > 0 ? [...sets.sites].sort(compareText) : undefined;
  const controls = sets.controls && sets.controls.size > 0 ? [...sets.controls].sort(compareText) : undefined;
  const boundaries = sets.boundaries && sets.boundaries.size > 0 ? [...sets.boundaries].sort(compareText) : undefined;
  const bands = sets.bands && sets.bands.size > 0 ? [...sets.bands].sort(compareText) : undefined;
  if (!ports && !sites && !controls && !boundaries && !bands) return undefined;
  return {
    ...(ports && { ports }),
    ...(sites && { sites }),
    ...(controls && { controls }),
    ...(boundaries && { boundaries }),
    ...(bands && { bands }),
  };
}

/** Intersect per-copy dropped sets when every copy of a use dropped an export name. */
function intersectDropped(
  perCopy: ReadonlyMap<string, ReadonlySet<string>>,
  totalCopies: number,
): ReadonlySet<string> {
  if (perCopy.size < totalCopies || totalCopies === 0) return EMPTY_SET;
  const sets = [...perCopy.values()];
  const out: Set<string> = new Set();
  for (const name of sets[0]!) {
    if (sets.every((s) => s.has(name))) out.add(name);
  }
  return out;
}

/** Fast structural scan checking whether a referenced part tree can drop any public export. */
function mayDropExports(use: IAutoMoviePartUse): boolean {
  if (use.when !== undefined || (use.copies?.length === 0 && use.course === undefined)) return true;
  const { part } = use;
  if (part.type === "reference") return true;
  if (part.type === "leaf" || part.type === "frame" || part.type === "import") {
    for (const port of Object.values(part.ports))
      if (port.when !== undefined) return true;
    if (part.sites)
      for (const site of Object.values(part.sites))
        if (site.when !== undefined) return true;
    return false;
  }
  if (part.type !== "assembly") return false;
  if (part.variants && part.variants.length > 0) return true;
  for (const join of Object.values(part.joins))
    if (join.when !== undefined) return true;
  if (part.ports)
    for (const port of Object.values(part.ports))
      if (port.when !== undefined) return true;
  if (part.sites)
    for (const site of Object.values(part.sites))
      if (site.when !== undefined) return true;
  if (part.controls)
    for (const ctrl of Object.values(part.controls))
      if (ctrl.when !== undefined) return true;
  if (part.boundaries)
    for (const boundary of Object.values(part.boundaries))
      if (boundary.when !== undefined) return true;
  if (part.bands)
    for (const band of Object.values(part.bands))
      if (band.when !== undefined) return true;
  for (const child of Object.values(part.uses))
    if (mayDropExports(child)) return true;
  return false;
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
  readonly units: Readonly<Record<string, string>>;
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

/** Enter any keyed map entry safely without invoking prototype setters. */
function setOwnValue<Value>(target: Record<string, Value>, name: string, value: Value): void {
  Object.defineProperty(target, name, { value, enumerable: true, configurable: true, writable: true });
}

/** Return an entry without its `when` predicate once choice evaluation has admitted it. */
function stripWhen<Entry extends { readonly when?: When }>(entry: Entry): Entry {
  const { when: _when, ...rest } = entry;
  return rest as Entry;
}

function joinLists<T>(a: readonly T[] | undefined, b: readonly T[] | undefined): readonly T[] | undefined {
  if (b === undefined) return a;
  if (a === undefined) return [...b];
  return [...a, ...b];
}

const EMPTY_CHOICES: Readonly<Record<string, string>> = {};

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
