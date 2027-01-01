import { AutoMovieGeometryModel, AutoMovieGeometryPartLaws, AutoMovieGeometryRandom } from "@automovie/geometry";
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

import { equalValues } from "../../records/equalValues";
import type { IBoundPartReference } from "./IBoundPartReference";
import type { IBoundPartTree } from "./IBoundPartTree";
import type { IDroppedExports } from "./IDroppedExports";
import type { IPartGiven } from "./IPartGiven";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartModelSource } from "./IPartModelSource";
import type { IPartOutline } from "./IPartOutline";
import { createPartGroupReader } from "./createPartGroupReader";
import { collectPartDraws } from "./collectPartDraws";
import { dropAbsentUses } from "./dropAbsentUses";
import { indexPartCourses } from "./indexPartCourses";
import { partCourseSegment } from "./partCourseSegment";
import { partCountSource } from "./partCountSource";
import { partDraw } from "./partDraw";
import { projectPartStructure } from "./projectPartStructure";
import { resolvePartDraw } from "./resolvePartDraw";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = readonly (string | number)[];
type Units = Readonly<Record<string, AutoMovieModelUnit>>;
type When = IAutoMovieModelDeclaration.IOccurrence["when"];
type Selection = Pick<IAutoMoviePartUse, "when" | "enabled">;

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
  expand = createPartGroupReader(models.visitGroup),
): IBoundPartTree {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  let rejectedCounts: Set<string> | undefined;
  let groupCounts: Map<Finding, string> | undefined;
  const told: Set<string> = new Set();
  const copies: Map<string, IAutoMoviePartUse> = new Map();
  const references: Map<string, IBoundPartReference> = new Map();
  const measurements = collectPartDraws();
  let placement = false;
  let mounted = false;
  const iterations: number[] = [];
  const ordinal = copy?.at.at(-1);
  if (typeof ordinal === "number") iterations.push(ordinal);
  const coursePaths: Set<string> = new Set();
  const boundResult: IBoundUseResult = missingPart(root, ["root"]) ? { use: root } : bindUse({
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
  const lookup = indexPartCourses(coursePaths, "binding");
  return {
    root: bound,
    drawn: measurements.drawn,
    ...(placement ? { placement: true } : {}),
    ...(mounted ? { mounted: true } : {}),
    copies,
    references,
    ...(coursePaths.size > 0 && { coursePaths: [...coursePaths] }),
    ...(boundResult.dropped && { dropped: boundResult.dropped }),
    copyAt: (path) => lookup(copies, path),
    referenceAt: (path) => lookup(references, path),
    errors: groupCounts && rejectedCounts ? errors.filter(keepFinding) : errors,
    warnings,
  };

  function keepFinding(entry: Finding): boolean {
    const key = groupCounts?.get(entry);
    return key === undefined || !rejectedCounts?.has(key);
  }

  /** Diagnose the authored source once, before binding any copies of the use. */
  function missingPart(use: IAutoMoviePartUse, at: Path): boolean {
    if (use.part !== undefined && use.part !== null) return false;
    tell(errors, finding("missing", [...at, "part"], null,
      "A part or a part-model reference", "The part use has no source.",
      "Supply a part or a reference to a registered part-model."));
    return true;
  }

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
    const { path, at, around, copy } = occurrence;
    let use = occurrence.use;
    const draw = occurrence.given?.resolved ? undefined : partDraw(use);
    const drawAt: Path = use.draw ? [...at, "draw"] : [...at, "part", "draw"];
    const selectedModel: IPartModelKey | undefined = use.part.type === "reference"
      ? models.select?.(use.part.id, use.part.scope) ?? use.part
      : undefined;
    const target: IAutoMoviePartUse | null =
      selectedModel ? models.resolve(selectedModel.id, selectedModel.scope) : null;
    const stated: IStated = readStated(occurrence, target);
    const statedChoices = occurrence.given?.resolved
      ? occurrence.given.choices ?? EMPTY_CHOICES
      : readStatedChoices(occurrence, target);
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
    let choices: Readonly<Record<string, string>> = occurrence.given?.resolved ? statedChoices : around.choices;
    let selectedChoices = statedChoices;
    const definition = use.part.type === "assembly" || use.part.type === "leaf" ? use.part : undefined;
    if (draw !== undefined) {
      const mount = use.attach ?? definition?.attach;
      const names = draw.wearer && [...new Set(Object.values(draw.wearer).filter((name) => name !== undefined))];
      const measured = mount && names?.length
        ? models.measure?.(mount, use.attach ? [...at, "attach"] : [...at, "part", "attach"], names)
        : undefined;
      const drawn = (models.draw ?? resolvePartDraw)(draw, seed(), stated.values, statedChoices, measured);
      measurements.add(path, { dimensions: drawn.values, provenance: drawn.provenance });
      selectedChoices = drawn.choices;
      const placed = (finding: Finding): Finding => ({
        ...finding,
        segments: placeOf(finding.segments, stated.places) ?? [...drawAt, ...finding.segments],
      });
      for (const finding of drawn.errors) {
        tell(errors, placed(finding));
        const [field, name] = finding.segments;
        if (field !== "fixed" || typeof name !== "string" || finding.kind !== "range") continue;
        const source = partCountSource(draw, drawn.choices, name);
        if (!source || typeof finding.value !== "number") continue;
        // An assembly can state a count on its own draw or on a supporting
        // child. Keep the original draw failure at its authored location.
        rejectedCounts ??= new Set();
        rejectedCounts.add(countKey(at, name, finding.value, source.reason, source.minimum, source.maximum));
        if (at.at(-3) === "part" && at.at(-2) === "uses")
          rejectedCounts.add(countKey(at.slice(0, -3), name, finding.value, source.reason, source.minimum, source.maximum));
      }
      for (const finding of drawn.warnings) tell(warnings, placed(finding));
      values = { ...values, ...drawn.values };
      choices = { ...choices, ...drawn.choices };
    }
    let units: Units = {
      ...occurrence.given?.units,
      ...draw?.units,
    };
    const unknowns = use.unknowns ?? definition?.unknowns;
    if (use.attach || definition?.attach) mounted = true;
    if (draw || unknowns || use.coats || mounted) placement = true;
    if (unknowns || use.equations || definition?.equations) {
      // Expressions can read enclosing quantities. An unknown introduces
      // a local name whose unit comes from this draw or its own move.
      const lawUnits = { ...around.units, ...units };
      for (const { id } of unknowns ?? [])
        if (!Object.hasOwn(units, id)) delete lawUnits[id];
      const solved = AutoMovieGeometryPartLaws.bind(
        use, extend(around.values, values), lawUnits, choices,
      );
      if (!solved.success)
        for (const error of solved.errors) tell(errors, { ...error, segments: [...at, ...error.segments] });
      for (const warning of solved.warnings ?? [])
        tell(warnings, { ...warning, segments: [...at, ...warning.segments] });
      if (solved.value) {
        use = solved.value.use;
        const sizes: Record<string, number> = {};
        const measures: Record<string, AutoMovieModelUnit> = {};
        for (const { id } of unknowns ?? []) {
          if (!Object.hasOwn(solved.value.values, id)) continue;
          setOwnValue(sizes, id, solved.value.values[id]!);
          const declared = unitOf(units, id);
          const inferred = solved.value.units[id];
          if (declared !== undefined) setOwnValue(measures, id, declared);
          else if (inferred === "m" || inferred === "degrees" || inferred === "")
            setOwnValue(measures, id, inferred);
        }
        measurements.add(path, {
          dimensions: sizes, provenance: { units: measures, bands: {}, figures: {}, models: {} },
        });
        units = { ...units, ...measures };
        values = { ...values, ...sizes };
      }
    }
    if (copy === undefined && use.course !== undefined && use.copies === undefined)
      coursePaths.add(JSON.stringify([...path.slice(0, -1), partCourseSegment(path.at(-1)!, use.course)]));
    const slotAt = [...at, "slot"];
    const boundSlot = use.part.type === "reference" ? undefined :
      bindSlot(use.slot, slotAt, around, { values, units });
    const effectiveScale: number | undefined = readScale(occurrence);
    const preserved = {
      ...(use.coats && { coats: use.coats }),
      ...(use.ground && { ground: use.ground }),
      ...(use.attach && { attach: use.attach }),
      ...(use.correction && { correction: use.correction }),
      ...(use.relations && { relations: use.relations }),
      ...(use.fits && { fits: use.fits }),
      ...(use.frictions && { frictions: use.frictions }),
      ...(use.stems && { stems: use.stems }),
      ...(use.acoustic !== undefined && { acoustic: use.acoustic }),
      ...(use.location && { location: use.location }),
      ...(use.mirror && { mirror: use.mirror }),
      ...(use.share !== undefined && { share: use.share }),
      ...(use.densityFrom !== undefined && { densityFrom: use.densityFrom }),
      ...(copy === undefined && use.course && { course: use.course }),
      ...(boundSlot !== undefined && { slot: boundSlot }),
    };
    const { part } = use;
    if (part.type === "reference") {
      if (part.id === "")
        tell(errors, finding("range", [...at, "part", "id"], part.id,
          "A non-empty part-model identifier", "Referenced part-model id cannot be empty.",
          "Specify a registered part-model id."));
      const scope = selectedModel?.scope;
      const outline = target && models.outline(part.id, scope);
      const refGiven = target !== null && outline !== null
        ? giveTo(outline, target, {
            values,
            units,
            choices: selectedChoices,
            resolved: draw !== undefined || occurrence.given?.resolved === true,
            own,
            seed,
            scale: effectiveScale,
          })
        : undefined;
      let drawn: IBoundPartTree["drawn"] | null | undefined;
      const slot = bindSlot(use.slot, slotAt, around, { values, units }, () => {
        if (drawn === undefined && target && !outline?.cyclic && !refGiven?.given?.resolved)
          drawn = models.drawn?.(part.id, refGiven?.given, scope) ?? null;
        return drawn ?? undefined;
      });
      references.set(JSON.stringify(path), {
        at: [...at, "part"],
        ...(iterations.length && { iterations: [...iterations] }),
        ...(scope !== undefined && { scope }),
        ...(outline?.cyclic && { cyclic: true }),
        ...(refGiven ?? {}),
      });
      let refDropped: IDroppedExports | undefined;
      if (
        target !== null &&
        (models.dropped !== undefined || !activeRefs.has(part.id)) &&
        !outline?.cyclic &&
        mayDropExports(target, expand)
      ) {
        if (models.dropped !== undefined) {
          refDropped = models.dropped(part.id, refGiven?.given, scope);
        } else {
          const cacheKey: string = JSON.stringify([part.id, scope, refGiven?.given ?? null]);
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
              undefined,
              expand,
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
        use: {
          part, ...preserved, ...(slot && { slot }), ...fallbackScale, ...(detail && { detail }),
          ...(Object.keys(choices).length > 0 && { choices }),
        },
        ...(refDropped && { dropped: refDropped }),
      };
    }
    // Only the uses of an assembly read what stands around them.
    let bound: IAutoMoviePartUse["part"] = part;
    let dropped: IDroppedExports | undefined;
    if (part.type === "assembly") {
      const place = [...at, "part"];
      let assembly = part.draw || part.bindings ? withoutDraw(part) : part;
      if (assembly.joins === null || assembly.joins === undefined) {
        tell(errors, finding("missing", [...place, "joins"], null,
          "An assembly join map", "The assembly does not state its joins.",
          "Supply the joins, using an empty map for a single unjoined part."));
        assembly = { ...assembly, joins: {} };
      }
      const expanded = expand(assembly, (entry) => {
        const placed = { ...entry, segments: [...place, ...entry.segments] };
        const name = entry.segments.at(-1);
        const range = entry.feasible;
        if (entry.kind === "range" && entry.segments.at(-2) === "count" && typeof name === "string" &&
            typeof entry.value === "number" && range?.kind === "range" &&
            range.minimum !== null && range.maximum !== null)
          (groupCounts ??= new Map()).set(placed,
            countKey(at, name, entry.value, entry.reason, range.minimum, range.maximum));
        tell(entry.severity === "warning" ? warnings : errors, placed);
      });
      const assembled = bindAssembly(expanded, path, place, {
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
      draw === undefined && !occurrence.given?.resolved &&
      use.choices === undefined && Object.keys(choices).length === 0 &&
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
        draw: { family: draw?.family ?? "", units },
        ...(Object.keys(choices).length > 0 && { choices }),
      },
      ...(dropped && { dropped }),
    };
  }

  /** Evaluate any numeric expressions inside `use.slot.demand.maxSize` against bound quantities. */
  function bindSlot(
    slot: IAutoMoviePartSlot | undefined,
    at: Path,
    scope: Pick<IAround, "values" | "units">,
    local: Pick<IAround, "values" | "units">,
    registered?: () => IBoundPartTree["drawn"] | undefined,
  ): IAutoMoviePartSlot | undefined {
    if (slot?.prior) {
      const prior = slot.prior.map((constraint, index) => ({
        ...constraint,
        demand: bindSlot(constraint, [...at, "prior", index], scope, local, registered)!.demand!,
      }));
      slot = { ...slot, prior };
    }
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
        raw, scope.values, scope.units, "m", (name) => {
          const fill = registered?.();
          const filled = fill && (Object.hasOwn(fill.dimensions, name) || Object.hasOwn(fill.provenance.units, name))
            ? fill : undefined;
          const values = filled?.dimensions ?? local.values;
          const units = filled?.provenance.units ?? local.units;
          const value = Object.hasOwn(values, name) ? values[name] : undefined;
          const unit = Object.hasOwn(units, name) ? units[name] : undefined;
          return value === undefined ? undefined : { value, ...(unit !== undefined && { unit }) };
        },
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

  /** Resolve choices first so an omitted entry never reads its dimensions. */
  function selected(
    entry: Selection,
    at: Path,
    choices: Readonly<Record<string, string>>,
    scope?: IAround,
  ): boolean {
    if (!holds(choices, entry.when, at)) return false;
    if (entry.enabled === undefined || !scope) return true;
    const place = [...at, "enabled"];
    const result = AutoMovieGeometryModel.evaluatePartExpression(
      entry.enabled, scope.values, scope.units, "",
    );
    if (!result.success) {
      for (const error of result.errors)
        tell(errors, { ...error, segments: [...place, ...error.segments] });
      return false;
    }
    if (result.value === 0 || result.value === 1) return result.value === 1;
    tell(errors, finding("range", place, result.value, "0 or 1",
      "An entry condition must give 0 or 1.",
      "Compare the measurements that determine whether this entry applies."));
    return false;
  }

  /** Keep an unguarded map by reference. */
  function pruneConditionalMap<Entry extends Selection>(
    rows: Readonly<Record<string, Entry>>,
    at: Path,
    choices: Readonly<Record<string, string>>,
    scope?: IAround,
  ): {
    readonly entries: Readonly<Record<string, Entry>>;
    readonly dropped: ReadonlySet<string>;
    readonly changed: boolean;
  } {
    if (!Object.values(rows).some((entry) => entry.when !== undefined || entry.enabled !== undefined))
      return { entries: rows, dropped: EMPTY_SET, changed: false };
    const entries: Record<string, Entry> = {};
    const dropped: Set<string> = new Set();
    for (const [key, entry] of Object.entries(rows)) {
      if (entry.when === undefined && entry.enabled === undefined) {
        setOwnValue(entries, key, entry);
        continue;
      }
      if (!selected(entry, [...at, key], choices, scope)) {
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
    { cyclic, draws }: IPartOutline,
    target: IAutoMoviePartUse,
    { values, units, choices, own, seed, scale, resolved }: {
      readonly resolved: boolean;
      readonly values: Readonly<Record<string, number>>;
      readonly units: Units;
      readonly choices: Readonly<Record<string, string>>;
      readonly own: number | undefined;
      readonly seed: () => number | undefined;
      readonly scale: number | undefined;
    },
  ): Pick<IBoundPartReference, "given"> {
    // What contains itself is told by whoever compiles it, and has no sizes to give on.
    if (cyclic) return {};
    const seeded: boolean = target.seed !== undefined || (!resolved && partDraw(target)?.seed !== undefined);
    const lent: number | undefined = !draws ? undefined : seeded ? own : seed();
    const hasChoices: boolean = Object.keys(choices).length > 0;
    if (!resolved && Object.keys(values).length === 0 && !hasChoices && lent === undefined && scale === undefined)
      return {};
    return {
      given: {
        ...(resolved && { resolved: true }),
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
      if (use.scale > 0 && use.scale < Infinity) {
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
    const givenScale: number | undefined = given?.scale;
    if (givenScale === undefined && ownScale === undefined) return undefined;
    const product: number = (givenScale ?? 1) * (ownScale ?? 1);
    // Two admitted scales can overflow or underflow when combined.
    if (product === Infinity || product <= 0) {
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
    collectAxes((partDraw(use) ?? (target && partDraw(target)))?.choices);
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
          : [given?.resolved ? undefined : partDraw(use)?.seed, use.draw ? [...at, "draw"] : [...at, "part", "draw"]];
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
        setOwnValue(values, name, value);
        if (place === null) places.delete(name);
        else places.set(name, [...place, name]);
      }
    };
    const draw = given?.resolved ? undefined : partDraw(use);
    const drawAt: Path = use.draw ? [...at, "draw"] : [...at, "part", "draw"];
    const own: Units = draw?.units ?? {};
    const theirs: Units = target && !draw ? partDraw(target)?.units ?? {} : {};
    state(draw?.fixed, [...drawAt, "fixed"]);
    function bind(bindings: IAutoMoviePartUse["bindings"], path: Path, assembly: boolean): void {
      for (const [name, expression] of Object.entries(bindings ?? {})) {
        const unit = unitOf(own, name) ?? unitOf(theirs, name);
        if (assembly && unit === undefined) {
          tell(errors, finding("reference", [...path, name], name, "A declared assembly dimension",
            `The assembly draw has no dimension named "${name}".`,
            "Bind a dimension declared in the assembly draw's units."));
          continue;
        }
        const value = AutoMovieGeometryModel.evaluatePartExpression(
          expression, around.values, around.units, unit,
        );
        if (value.success) state({ [name]: value.value }, path);
        else
          for (const error of value.errors)
            tell(errors, { ...error, segments: [...path, name, ...error.segments] });
      }
    }
    if (!given?.resolved && !use.draw && use.part?.type === "assembly")
      bind(use.part.bindings, [...at, "part", "bindings"], true);
    bind(use.bindings, [...at, "bindings"], false);
    state(use.values, [...at, "values"]);
    if (copy !== undefined) state(copy.value.values, [...copy.at, "values"]);
    // The occurrence that gives a size is not here, so a fault is told at the draw that reads it.
    state(given?.values, null);
    for (const name of Object.keys(own)) {
      const other: string | undefined = unitOf(theirs, name);
      if (other === undefined || other === own[name]) continue;
      tell(errors, finding("range", [...drawAt, "units", name], own[name]!, other,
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
    const basePorts = declared.ports && pruneConditionalMap(declared.ports, [...at, "ports"], around.choices, around);
    if (basePorts) for (const name of basePorts.dropped) droppedExportPorts.add(name);
    const baseSites = declared.sites && pruneConditionalMap(declared.sites, [...at, "sites"], around.choices, around);
    if (baseSites) for (const name of baseSites.dropped) droppedSites.add(name);
    const baseBoundaries = declared.boundaries && pruneConditionalMap(declared.boundaries, [...at, "boundaries"], around.choices, around);
    if (baseBoundaries) for (const name of baseBoundaries.dropped) droppedExportBoundaries.add(name);
    const baseControls = declared.controls && pruneConditionalMap(declared.controls, [...at, "controls"], around.choices, around);
    if (baseControls) for (const name of baseControls.dropped) droppedExportControls.add(name);
    const baseBands = declared.bands && pruneConditionalMap(declared.bands, [...at, "bands"], around.choices, around);
    if (baseBands) for (const name of baseBands.dropped) droppedExportBands.add(name);
    const baseWebs = declared.webs && pruneConditionalMap(declared.webs, [...at, "webs"], around.choices);
    const baseCovers = declared.covers && pruneConditionalMap(declared.covers, [...at, "covers"], around.choices);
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
      Boolean(baseCovers?.changed) ||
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
          ...(baseCovers && { covers: baseCovers.entries }),
          ...(baseLines && { lines: baseLines.entries }),
          ...(baseLights && { lights: baseLights.entries }),
          ...(baseSeams.entries !== undefined && { seams: baseSeams.entries }),
          ...(baseGuides.entries !== undefined && { guides: baseGuides.entries }),
          ...(baseOutputs.entries !== undefined && { outputs: baseOutputs.entries }),
          ...(baseFragments.entries !== undefined && { fragments: baseFragments.entries }),
        }
      : declared;
    let changed: boolean = anyBaseClauseChanged;

    const absent: Set<string> = new Set();
    let variantOf: Map<string, number> | undefined;
    if (assembly.variants !== undefined) {
      changed = true;
      const { variants, ...baseAssembly } = assembly;
      if (variants.some((variant) => variant.uses !== undefined)) variantOf = new Map();
      assembly = mergeVariants(
        baseAssembly,
        variants,
        at,
        around,
        {
          absent,
          variantOf,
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
      const variant = variantOf?.get(name);
      const place: Path = variant === undefined
        ? [...at, "uses", name]
        : [...at, "variants", variant, "uses", name];
      const stands = selected(use, place, around.choices, around);
      // A course beside copies is still a conflict for the assembler to report.
      if (!stands || (use.copies?.length === 0 && use.course === undefined) || missingPart(use, place)) {
        absent.add(name);
        continue;
      }
      if (use.copies === undefined) {
        const active = use.enabled === undefined ? use : stripWhen(use);
        const bound = bindUse({ use: active, path: [...path, name], at: place, around });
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

    // Binding removes draw inputs and moves reference overrides and copies
    // into occurrence tables. Compare both representations before placement.
    const rig = assembly.rig;
    if (rig?.symmetries?.some((row) => row.sameParts !== undefined)) {
      const symmetries = rig.symmetries.map((row, index): IAutoMoviePartAssembly.ISymmetry => {
        if (row.sameParts === undefined) return row;
        const { sameParts: [left, right], enabled, ...map } = row;
        const place: Path = [...at, "rig", "symmetries", index];
        if (selected({ enabled }, place, around.choices, around) &&
            Object.hasOwn(uses, left) && Object.hasOwn(uses, right) &&
            equalValues(projectPartStructure(assembly.uses[left]!), projectPartStructure(assembly.uses[right]!)) &&
            ((assembly.uses[left] === uses[left] && assembly.uses[right] === uses[right]) ||
              equalValues(projectPartStructure(uses[left]!), projectPartStructure(uses[right]!))) &&
            ((!copies.size && !references.size) ||
              sameOccurrences(uses[left]!, path, left, path, right))) return map;
        // Keep the authored index for findings on subsequent maps.
        return { ...map, enabled: 0 };
      });
      assembly = { ...assembly, rig: { ...rig, symmetries } };
    }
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

  /** Compare inputs stored separately from two structurally equal bound children. */
  function sameOccurrences(
    use: IAutoMoviePartUse,
    left: readonly string[], a: string,
    right: readonly string[], b: string,
    inCopy: boolean = false,
  ): boolean {
    if (!inCopy && use.copies) {
      for (const { key } of use.copies) {
        const first: string = `${a}[${key}]`;
        const second: string = `${b}[${key}]`;
        const one = copies.get(JSON.stringify([...left, first]));
        const other = copies.get(JSON.stringify([...right, second]));
        if (!one || !other || !equalValues(projectPartStructure(one), projectPartStructure(other)) ||
            !sameOccurrences(one, left, first, right, second, true)) return false;
      }
      return true;
    }
    const first: string[] = [...left, a];
    const second: string[] = [...right, b];
    if (use.part.type === "reference") {
      const one = references.get(JSON.stringify(first));
      const other = references.get(JSON.stringify(second));
      return !!one && !!other && !one.cyclic && !other.cyclic &&
        equalValues(one.scope, other.scope) && equalValues(one.given, other.given);
    }
    if (use.part.type === "assembly")
      for (const [name, child] of Object.entries(use.part.uses))
        if (!sameOccurrences(child, first, name, second, name)) return false;
    return true;
  }

  /** Merge active choice-gated variants into an already-guarded base assembly and record omitted identifiers. */
  function mergeVariants(
    base: Omit<IAutoMoviePartAssembly, "variants">,
    variants: readonly IAutoMoviePartAssembly.IVariant[],
    at: Path,
    around: IAround,
    dropped: {
      readonly absent: Set<string>;
      readonly variantOf: Map<string, number> | undefined;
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
    const { choices } = around;
    let baseId: string = base.base;
    let baseVariantIndex: number | undefined;
    let balance: IAutoMoviePartAssembly["balance"] = base.balance;
    let balanceVariantIndex: number | undefined;
    const uses: Record<string, IAutoMoviePartUse> | undefined = dropped.variantOf ? {} : undefined;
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
      const pruned = pruneConditionalMap(source, [...variantPlace, field], choices, around);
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

    // Inactive uses leave their name available to another clause. Only remove
    // dependent joins and exports if no active clause ultimately supplies it.
    function addUses(rows: IAutoMoviePartAssembly["uses"], place: Path, index?: number): void {
      for (const [name, use] of Object.entries(rows)) {
        const source: Path = [...place, "uses", name];
        if (!selected(use, source, choices, around) || (use.copies?.length === 0 && use.course === undefined)) {
          if (!Object.hasOwn(uses!, name)) dropped.absent.add(name);
        } else if (Object.hasOwn(uses!, name)) {
          tell(errors, finding("conflict", source, name,
            "Unique use names across the assembly and its active variants",
            `Another active use already names "${name}".`,
            "Choose distinct names or mutually exclusive conditions."));
        } else {
          dropped.absent.delete(name);
          setOwn(uses!, name, use.when === undefined && use.enabled === undefined ? use : stripWhen(use));
          if (index !== undefined) dropped.variantOf!.set(name, index);
        }
      }
    }
    if (uses) addUses(base.uses, at);
    for (let index: number = 0; index < variants.length; ++index) {
      const variant = variants[index]!;
      const variantPlace: Path = [...at, "variants", index];
      if (!holds(choices, variant.when, variantPlace)) {
        if (variant.uses)
          for (const name of Object.keys(variant.uses))
            if (!Object.hasOwn(uses!, name)) dropped.absent.add(name);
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
      if (variant.uses) addUses(variant.uses, variantPlace, index);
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
      ...(uses && { uses }),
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
      ...(joinLists(target.restPairs, source.restPairs) && { restPairs: joinLists(target.restPairs, source.restPairs) }),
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
      iterations.push(i);
      const boundCopy: IBoundUseResult = bindUse({ use, path: below, at, around, copy: { value: copy, at: place } });
      iterations.pop();
      copies.set(JSON.stringify(below), boundCopy.use);
      if (boundCopy.dropped) copyDropped.set(copy.key, boundCopy.dropped);
      const { key, frame, detail } = copy;
      own.push({ key, ...(frame && { frame }), ...(detail && { detail }) });
    }
    const validContainerScale: number | undefined =
      use.scale !== undefined &&
      use.scale < Infinity &&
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
        ...(use.densityFrom !== undefined && { densityFrom: use.densityFrom }),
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

/** Preserve nonfinite rejected inputs that JSON alone would collapse to null. */
function countKey(
  at: Path, name: string, value: number, reason: string, minimum: number, maximum: number,
): string {
  return JSON.stringify([at, name, String(value), reason, minimum, maximum]);
}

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
function mayDropExports(use: IAutoMoviePartUse, expand: ReturnType<typeof createPartGroupReader>): boolean {
  if (use.part === undefined || use.part === null || use.when !== undefined || use.enabled !== undefined ||
      (use.copies?.length === 0 && use.course === undefined)) return true;
  const part = use.part.type === "assembly" ? expand(use.part) : use.part;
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
  for (const join of Object.values(part.joins ?? {}))
    if (join.when !== undefined) return true;
  if (part.ports)
    for (const port of Object.values(part.ports))
      if (port.when !== undefined || port.enabled !== undefined) return true;
  if (part.sites)
    for (const site of Object.values(part.sites))
      if (site.when !== undefined || site.enabled !== undefined) return true;
  if (part.controls)
    for (const ctrl of Object.values(part.controls))
      if (ctrl.when !== undefined || ctrl.enabled !== undefined) return true;
  if (part.boundaries)
    for (const boundary of Object.values(part.boundaries))
      if (boundary.when !== undefined || boundary.enabled !== undefined) return true;
  if (part.bands)
    for (const band of Object.values(part.bands))
      if (band.when !== undefined || ("enabled" in band && band.enabled !== undefined)) return true;
  for (const child of Object.values(part.uses))
    if (mayDropExports(child, expand)) return true;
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

function withoutDraw({ draw: _draw, bindings: _bindings, ...assembly }: IAutoMoviePartAssembly): IAutoMoviePartAssembly {
  return assembly;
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

/** Do not evaluate an admitted entry again in a different scope. */
function stripWhen<Entry extends Selection>(entry: Entry): Entry {
  const { when: _when, enabled: _enabled, ...rest } = entry;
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
