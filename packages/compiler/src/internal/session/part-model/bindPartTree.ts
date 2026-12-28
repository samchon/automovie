import { AutoMovieGeometryModel, AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartCopy,
  IAutoMoviePartFixed,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartLeaf,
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
type When = IAutoMovieModelDeclaration.IOccurrence["when"];

interface IDroppedExports {
  readonly ports?: ReadonlySet<string>;
  readonly sites?: ReadonlySet<string>;
  readonly controls?: ReadonlySet<string>;
}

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
): IBoundPartTree {
  return bindTreeInternal(id, root, models, given, copy, new Set([id])).tree;
}

function bindTreeInternal(
  id: string,
  root: IAutoMoviePartUse,
  models: IPartModelSource,
  given: IPartGiven | undefined,
  copy: IOccurrence["copy"] | undefined,
  activeRefs: ReadonlySet<string>,
): { readonly tree: IBoundPartTree; readonly dropped?: IDroppedExports } {
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const told: Set<string> = new Set();
  const copies: Map<string, IAutoMoviePartUse> = new Map();
  const references: Map<string, IBoundPartReference> = new Map();
  const coursePaths: Set<string> = new Set();
  const refDroppedCache: Map<string, IDroppedExports | undefined> = new Map();
  const boundResult: IBoundUseResult = bindUse({
    use: root,
    path: [id],
    at: ["root"],
    around: { values: given?.values ?? {}, units: given?.units ?? {}, choices: {}, seed: () => undefined },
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
    tree: {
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
    },
    ...(boundResult.dropped && { dropped: boundResult.dropped }),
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
      const refGiven = target !== null ? giveTo(part.id, target, { values, units, own, seed }) : undefined;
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
          ).dropped;
          refDroppedCache.set(cacheKey, refDropped);
        }
      }
      const detail: IAutoMoviePartUse["detail"] = copy?.value.detail ?? use.detail ?? target?.detail;
      return {
        use: { part, ...preserved, ...(detail && { detail }) },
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
    } else if (part.type === "leaf" || part.type === "frame") {
      const pruned = bindDirectPart(part, [...at, "part"], choices);
      bound = pruned.part;
      dropped = pruned.dropped;
    }
    const detail: IAutoMoviePartUse["detail"] = copy?.value.detail ?? use.detail;
    if (
      bound === part &&
      use.draw === undefined &&
      Object.keys(values).length === 0 &&
      detail === use.detail &&
      (copy === undefined || use.course === undefined)
    )
      return { use, ...(dropped && { dropped }) };
    return {
      use: {
        part: bound,
        ...preserved,
        ...(detail && { detail }),
        values,
        draw: { family: use.draw?.family ?? "", units },
      },
      ...(dropped && { dropped }),
    };
  }

  /** Prune `when`-gated ports and sites directly declared on a leaf or empty frame. */
  function bindDirectPart<Part extends IAutoMoviePartLeaf | IAutoMoviePartFrameOnly>(
    part: Part,
    at: Path,
    choices: Readonly<Record<string, string>>,
  ): { readonly part: Part; readonly dropped?: IDroppedExports } {
    const ports = pruneConditionalMap(part.ports, [...at, "ports"], choices);
    const sites = part.sites ? pruneConditionalMap(part.sites, [...at, "sites"], choices) : undefined;
    const droppedPorts = ports.dropped.size > 0 ? ports.dropped : undefined;
    const droppedSites = sites && sites.dropped.size > 0 ? sites.dropped : undefined;
    if (!ports.changed && !sites?.changed) return { part };
    return {
      part: {
        ...part,
        ...(ports.changed && { ports: ports.entries }),
        ...(sites?.changed && { sites: sites.entries }),
      },
      ...((droppedPorts || droppedSites) && {
        dropped: {
          ...(droppedPorts && { ports: droppedPorts }),
          ...(droppedSites && { sites: droppedSites }),
        },
      }),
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
    declared: IAutoMoviePartAssembly,
    path: readonly string[],
    at: Path,
    around: IAround,
  ): { readonly assembly: IAutoMoviePartAssembly; readonly dropped?: IDroppedExports } {
    const droppedJoints: Set<string> = new Set();
    const droppedSites: Set<string> = new Set();
    const droppedChannels: Set<string> = new Set();
    const droppedLines: Set<string> = new Set();
    const droppedLights: Set<string> = new Set();
    const droppedExportPorts: Set<string> = new Set();
    const droppedExportControls: Set<string> = new Set();

    let assembly: IAutoMoviePartAssembly = declared;
    let changed: boolean = false;

    if (declared.variants !== undefined) {
      changed = true;
      const { variants, ...baseAssembly } = declared;
      assembly = mergeVariants(
        baseAssembly,
        variants,
        at,
        around.choices,
        {
          droppedJoints,
          droppedSites,
          droppedChannels,
          droppedLines,
          droppedLights,
          droppedExportPorts,
          droppedExportControls,
        },
      );
    }

    const uses: Record<string, IAutoMoviePartUse> = {};
    const absent: Set<string> = new Set();
    const childPorts: Map<string, ReadonlySet<string>> = new Map();
    const childSites: Map<string, ReadonlySet<string>> = new Map();
    const childControls: Map<string, ReadonlySet<string>> = new Map();
    const childCopyPorts: Map<string, ReadonlyMap<string, ReadonlySet<string>>> = new Map();
    const childCopySites: Map<string, ReadonlyMap<string, ReadonlySet<string>>> = new Map();
    const childCopyControls: Map<string, ReadonlyMap<string, ReadonlySet<string>>> = new Map();
    let joined: ReadonlyMap<string, ReadonlySet<string | undefined>> | undefined;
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
        if (bound.dropped?.ports?.size) childPorts.set(name, bound.dropped.ports);
        if (bound.dropped?.sites?.size) childSites.set(name, bound.dropped.sites);
        if (bound.dropped?.controls?.size) childControls.set(name, bound.dropped.controls);
      } else {
        const bound = bindCopies((joined ??= joinedCopies(assembly)).get(name), name, use, use.copies, path, place, around);
        changed ||= bound.use !== use;
        setOwn(uses, name, bound.use);
        if (bound.copyDropped && bound.copyDropped.size > 0) {
          const perPorts: Map<string, ReadonlySet<string>> = new Map();
          const perSites: Map<string, ReadonlySet<string>> = new Map();
          const perControls: Map<string, ReadonlySet<string>> = new Map();
          for (const [copyKey, d] of bound.copyDropped) {
            if (d.ports?.size) perPorts.set(copyKey, d.ports);
            if (d.sites?.size) perSites.set(copyKey, d.sites);
            if (d.controls?.size) perControls.set(copyKey, d.controls);
          }
          if (perPorts.size > 0) childCopyPorts.set(name, perPorts);
          if (perSites.size > 0) childCopySites.set(name, perSites);
          if (perControls.size > 0) childCopyControls.set(name, perControls);
          const totalCopies: number = bound.use.copies?.length ?? 0;
          if (totalCopies > 0) {
            const allDroppedPorts = intersectDropped(perPorts, totalCopies);
            const allDroppedSites = intersectDropped(perSites, totalCopies);
            const allDroppedControls = intersectDropped(perControls, totalCopies);
            if (allDroppedPorts.size > 0) childPorts.set(name, allDroppedPorts);
            if (allDroppedSites.size > 0) childSites.set(name, allDroppedSites);
            if (allDroppedControls.size > 0) childControls.set(name, allDroppedControls);
          }
        }
      }
    }

    const joins = pruneConditionalMap(assembly.joins, [...at, "joins"], around.choices);
    for (const name of joins.dropped) {
      if (assembly.joins[name]?.type !== "fixed") droppedJoints.add(name);
    }
    const ports = assembly.ports && pruneConditionalMap(assembly.ports, [...at, "ports"], around.choices);
    if (ports) for (const name of ports.dropped) droppedExportPorts.add(name);
    const sites = assembly.sites && pruneConditionalMap(assembly.sites, [...at, "sites"], around.choices);
    if (sites) for (const name of sites.dropped) droppedSites.add(name);
    const boundaries = assembly.boundaries && pruneConditionalMap(assembly.boundaries, [...at, "boundaries"], around.choices);
    const controls = assembly.controls && pruneConditionalMap(assembly.controls, [...at, "controls"], around.choices);
    if (controls) for (const name of controls.dropped) droppedExportControls.add(name);
    const bands = assembly.bands && pruneConditionalMap(assembly.bands, [...at, "bands"], around.choices);
    const webs = assembly.webs && pruneConditionalMap(assembly.webs, [...at, "webs"], around.choices);
    const lines = assembly.lines && pruneConditionalMap(assembly.lines, [...at, "lines"], around.choices);
    if (lines) for (const name of lines.dropped) droppedLines.add(name);
    const lights = assembly.lights && pruneConditionalMap(assembly.lights, [...at, "lights"], around.choices);
    if (lights) for (const name of lights.dropped) droppedLights.add(name);
    const seams = pruneConditionalList(assembly.seams, [...at, "seams"], around.choices);
    const guides = pruneConditionalList(assembly.guides, [...at, "guides"], around.choices);
    const outputs = pruneConditionalList(assembly.outputs, [...at, "outputs"], around.choices);
    const fragments = pruneConditionalList(assembly.fragments, [...at, "fragments"], around.choices);

    const anyClauseChanged: boolean =
      joins.changed ||
      Boolean(ports?.changed) ||
      Boolean(sites?.changed) ||
      Boolean(boundaries?.changed) ||
      Boolean(controls?.changed) ||
      Boolean(bands?.changed) ||
      Boolean(webs?.changed) ||
      Boolean(lines?.changed) ||
      Boolean(lights?.changed) ||
      seams.changed ||
      guides.changed ||
      outputs.changed ||
      fragments.changed;

    const needsDrop: boolean =
      absent.size > 0 ||
      droppedJoints.size > 0 ||
      droppedSites.size > 0 ||
      droppedChannels.size > 0 ||
      droppedLines.size > 0 ||
      droppedLights.size > 0 ||
      childPorts.size > 0 ||
      childSites.size > 0 ||
      childControls.size > 0 ||
      childCopyPorts.size > 0 ||
      childCopySites.size > 0 ||
      childCopyControls.size > 0;

    if (!anyClauseChanged && !needsDrop) {
      return {
        assembly: changed ? { ...assembly, uses } : assembly,
      };
    }

    const updated: IAutoMoviePartAssembly = {
      ...assembly,
      uses,
      joins: joins.entries,
      ...(ports && { ports: ports.entries }),
      ...(sites && { sites: sites.entries }),
      ...(boundaries && { boundaries: boundaries.entries }),
      ...(controls && { controls: controls.entries }),
      ...(bands && { bands: bands.entries }),
      ...(webs && { webs: webs.entries }),
      ...(lines && { lines: lines.entries }),
      ...(lights && { lights: lights.entries }),
      ...(seams.entries !== undefined && { seams: seams.entries }),
      ...(guides.entries !== undefined && { guides: guides.entries }),
      ...(outputs.entries !== undefined && { outputs: outputs.entries }),
      ...(fragments.entries !== undefined && { fragments: fragments.entries }),
    };

    const finalAssembly: IAutoMoviePartAssembly = needsDrop
      ? dropAbsentUses(updated, {
          uses: absent,
          joints: droppedJoints,
          sites: droppedSites,
          channels: droppedChannels,
          lines: droppedLines,
          lights: droppedLights,
          ...(childPorts.size > 0 && { childPorts }),
          ...(childSites.size > 0 && { childSites }),
          ...(childControls.size > 0 && { childControls }),
          ...(childCopyPorts.size > 0 && { childCopyPorts }),
          ...(childCopySites.size > 0 && { childCopySites }),
          ...(childCopyControls.size > 0 && { childCopyControls }),
        })
      : updated;

    // Collect exports that were declared on this assembly (or an inactive variant) and pruned away.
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

    return {
      assembly: finalAssembly,
      ...((exportPorts.size > 0 || exportSites.size > 0 || exportControls.size > 0) && {
        dropped: {
          ...(exportPorts.size > 0 && { ports: exportPorts }),
          ...(exportSites.size > 0 && { sites: exportSites }),
          ...(exportControls.size > 0 && { controls: exportControls }),
        },
      }),
    };
  }

  /** Merge active choice-gated variants into an assembly and record inactive variant identifiers. */
  function mergeVariants(
    base: Omit<IAutoMoviePartAssembly, "variants">,
    variants: readonly IAutoMoviePartAssembly.IVariant[],
    at: Path,
    choices: Readonly<Record<string, string>>,
    dropped: {
      readonly droppedJoints: Set<string>;
      readonly droppedSites: Set<string>;
      readonly droppedChannels: Set<string>;
      readonly droppedLines: Set<string>;
      readonly droppedLights: Set<string>;
      readonly droppedExportPorts: Set<string>;
      readonly droppedExportControls: Set<string>;
    },
  ): IAutoMoviePartAssembly {
    let baseId: string = base.base;
    let baseVariantIndex: number | undefined;
    let balance: IAutoMoviePartAssembly["balance"] = base.balance;
    let balanceVariantIndex: number | undefined;
    let joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = { ...base.joins };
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

    function mergeMap<Value>(
      target: Record<string, Value> | undefined,
      source: Readonly<Record<string, Value>> | undefined,
      field: string,
      variantPlace: Path,
    ): Record<string, Value> | undefined {
      if (source === undefined) return target;
      const out: Record<string, Value> = target ?? {};
      for (const [key, value] of Object.entries(source)) {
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
        for (const name of Object.keys(variant.lines ?? {})) dropped.droppedLines.add(name);
        for (const name of Object.keys(variant.lights ?? {})) dropped.droppedLights.add(name);
        for (const channel of ((variant.rig as IAutoMovieModelRig | undefined)?.channels ?? []))
          dropped.droppedChannels.add(channel.id);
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
      joins = mergeMap(joins, variant.joins, "joins", variantPlace)!;
      ports = mergeMap(ports, variant.ports, "ports", variantPlace);
      controls = mergeMap(controls, variant.controls, "controls", variantPlace);
      sites = mergeMap(sites, variant.sites, "sites", variantPlace);
      boundaries = mergeMap(boundaries, variant.boundaries, "boundaries", variantPlace);
      bands = mergeMap(bands, variant.bands, "bands", variantPlace);
      webs = mergeMap(webs, variant.webs, "webs", variantPlace);
      lines = mergeMap(lines, variant.lines, "lines", variantPlace);
      lights = mergeMap(lights, variant.lights, "lights", variantPlace);
      if (variant.seams?.length) seams = [...(seams ?? []), ...variant.seams];
      if (variant.guides?.length) guides = [...(guides ?? []), ...variant.guides];
      if (variant.outputs?.length) outputs = [...(outputs ?? []), ...variant.outputs];
      if (variant.fragments?.length) fragments = [...(fragments ?? []), ...variant.fragments];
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

  /** @param joined Keys of the copies that a join names. Undefined among them stands for each copy. */
  function bindCopies(
    joined: ReadonlySet<string | undefined> | undefined,
    name: string,
    use: IAutoMoviePartUse,
    rows: readonly IAutoMoviePartCopy[],
    path: readonly string[],
    at: Path,
    around: IAround,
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
      if (copy.frame !== undefined && (joined?.has(undefined) || joined?.has(copy.key)))
        tell(errors, finding("conflict", [...place, "frame"], copy.key, "Either a copy frame or a structural join, not both",
          `Copy "${copy.key}" of "${name}" specifies both a copy frame and a structural join.`,
          "Remove the copy frame or disconnect the structural join for this occurrence."));
      // The assembler names a copy so.
      const below: readonly string[] = [...path, `${name}[${copy.key}]`];
      const boundCopy: IBoundUseResult = bindUse({ use, path: below, at, around, copy: { value: copy, at: place } });
      copies.set(JSON.stringify(below), boundCopy.use);
      if (boundCopy.dropped) copyDropped.set(copy.key, boundCopy.dropped);
      const { key, frame, detail } = copy;
      own.push({ key, ...(frame && { frame }), ...(detail && { detail }) });
    }
    return {
      use: {
        part: use.part,
        ...(use.location && { location: use.location }),
        ...(use.mirror && { mirror: use.mirror }),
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
  if (part.type === "leaf" || part.type === "frame") {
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
