import type {
  IAutoMovieChoiceCondition,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelChoice,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelDrawingFinish,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
  IAutoMovieModelReader,
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBall,
  IAutoMoviePartCopy,
  IAutoMoviePartFixed,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMoviePartOutput,
  IAutoMoviePartUse,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieGeometryUnreadNames } from "../../model/IAutoMovieGeometryUnreadNames";
import type { IAutoMovieGeometryUnreadNamesInput } from "../../model/IAutoMovieGeometryUnreadNamesInput";
import { createRandom } from "../counter-random/createRandom";
import { applyChoiceOverrides } from "../model-compiler/applyChoiceOverrides";
import { deriveNumericSeed } from "../counter-random/deriveNumericSeed";
import { deriveSeed } from "../counter-random/deriveSeed";
import { familyFinding } from "../family/familyFinding";
import { holdsChoice } from "../family/holdsChoice";
import { chooseModelOptions } from "../model-draw/chooseModelOptions";
import { drawModel } from "../model-draw/drawModel";
import { prepareModelRows } from "../model-draw/prepareModelRows";
import { selectModelClauses } from "../model-draw/selectModelClauses";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { evaluatePartExpression } from "./evaluatePartExpression";
import { createPartGroupReader } from "./createPartGroupReader";
import { samePartInputs } from "./samePartInputs";

type Path = readonly (string | number)[];
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type When = IAutoMovieChoiceCondition | readonly IAutoMovieChoiceCondition[] | undefined;
type Drive = "independent" | "follower" | "passive";
type JoinSpec = IAutoMoviePartFixed | IAutoMoviePartAxis | IAutoMoviePartBall;
type DrawLaw = IAutoMovieCompilerQueryContext.IData<
  NonNullable<IAutoMovieModelDraw["laws"]>[string]
>;
type DrawLimit = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelLimit>;
type DrawOption = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelOption>;

interface ISizeNode {
  readonly name: string;
  readonly segments: Path;
  readonly reportable: boolean;
  consumed: boolean;
  readonly deps: number[];
}

interface IQuantities {
  readonly values: Readonly<Record<string, number>>;
  readonly units: Readonly<Record<string, string>>;
}

interface ISizeScope {
  /** Resolve the draw only for a numerical condition on an assembly entry. */
  readonly quantities?: () => IQuantities;
  readonly parent: ISizeScope | null;
  readonly own: Map<string, number>;
  readonly shadowed?: ReadonlySet<string>;
  /** Node of a name that a referenced model receives, made when the model first reads it. */
  readonly input?: (name: string) => number;
}

interface ICoordNode {
  readonly kind: "channel" | "joint" | "form" | "import" | "share";
  readonly name: string;
  readonly segments: Path;
  readonly drive?: Drive;
  hasConsumer: boolean;
  readonly consumerDeps: number[];
  publishedControl?: {
    readonly name: string;
    readonly segments: Path;
  };
  reached: boolean;
  readonly reachTargets: number[];
}

interface IDeclaredCandidate {
  readonly kind: IAutoMovieGeometryUnreadNames.Kind;
  readonly nodeId: number;
}

interface IPartExports {
  readonly controls: ReadonlyMap<string, number>;
  readonly sites: ReadonlyMap<string, string>;
}

interface IRefAnalysis {
  /** Nodes of the names that the model takes from its use, by name. */
  readonly inputs: ReadonlyMap<string, number>;
  readonly exports: IPartExports;
}

interface IJoinedEntry<T> {
  readonly value: T;
  readonly path: Path;
}

/**
 * Collect active declared sizes, public controls and articulated joints in one pass over a raw
 * part-model tree before binding strips draw metadata, then propagate demand once per edge.
 *
 * Traces forwarded control aliases and quantity bindings through nested inline assemblies and
 * resolved `"part-model"` references, counts limits, checks, outcomes, forms, courses, outputs,
 * laws, latches, shares and loops as consumers, ignores absent variants and unit-only dictionary
 * entries, exempts passive joints, and avoids duplicating follower-without-law errors already
 * emitted by `resolvePartCouplings`. A reference whose model is unknown counts as reading every
 * name passed to it.
 */
export function findUnreadNames(
  input: IAutoMovieGeometryUnreadNamesInput,
): IAutoMovieResult<
  IAutoMovieGeometryUnreadNames,
  Finding,
  IAutoMovieGeometryUnreadNames | null
> {
  const expandPartGroups = createPartGroupReader();
  const sizeNodes: ISizeNode[] = [];
  const coordNodes: ICoordNode[] = [];
  const candidates: IDeclaredCandidate[] = [];
  const warnings: Finding[] = [];
  const toldConditions: Set<string> = new Set();
  const activeRefs: Set<string> = new Set();
  if (input.id !== "") activeRefs.add(input.id);
  const refMemo: Map<string, IRefAnalysis> = new Map();
  const visitedRefs: Set<string> = new Set();
  const declarations = new Map<string, IAutoMoviePartUse | null>();
  /**
   * Guards, open axes and references into an enclosing model visited so far. A guard and an
   * open axis read the values of one occurrence, an open axis its seed too, and such a
   * reference depends on what encloses it, so an analysis that met one belongs to that
   * occurrence alone.
   */
  let occurrenceReads = 0;
  /** Whether one declaration was visited more than once, so that its places repeat. */
  let revisited = false;

  const rootScope: ISizeScope | null = createRootGivenScope(input.values);
  const rootExports: IPartExports = visitUse({
    use: input.root,
    path: [input.id],
    at: ["root"],
    sizeScope: rootScope,
    choices: {},
    seed: () => undefined,
    givenSeed: () => input.seed,
    givenValues: input.values,
    givenChoices: input.choices,
  });

  // Seed forward joint reachability from root-published controls.
  for (const coordId of rootExports.controls.values()) {
    const node: ICoordNode = coordNodes[coordId]!;
    node.reached = true;
  }

  propagateSizeDemand(sizeNodes);
  propagateCoordConsumers(coordNodes);
  propagateCoordReach(coordNodes);

  const items: IAutoMovieGeometryUnreadNames.IItem[] = [];
  // Occurrences may select different bodies for the same declaration. A name is
  // read if any of them reads it, and is told once. Copy overrides have their own paths.
  const settledPaths = new Set<string>();
  if (revisited)
    for (const candidate of candidates) {
      if (candidate.kind === "size") {
        const node: ISizeNode = sizeNodes[candidate.nodeId]!;
        if (node.consumed) settledPaths.add(JSON.stringify(node.segments));
        continue;
      }
      const node: ICoordNode = coordNodes[candidate.nodeId]!;
      if (candidate.kind === "joint") {
        if (node.reached) settledPaths.add(JSON.stringify(node.segments));
      } else if (node.hasConsumer)
        settledPaths.add(JSON.stringify(node.publishedControl!.segments));
    }
  const settles = (segments: Path): boolean => {
    if (!revisited) return false;
    const path: string = JSON.stringify(segments);
    if (settledPaths.has(path)) return true;
    settledPaths.add(path);
    return false;
  };
  const reportedCoords: Set<number> = new Set();
  for (const candidate of candidates) {
    if (candidate.kind === "size") {
      const node: ISizeNode = sizeNodes[candidate.nodeId]!;
      if (!node.reportable || node.consumed || settles(node.segments)) continue;
      items.push({ kind: "size", name: node.name, segments: node.segments });
      warnings.push(
        unreadWarning(
          node.segments,
          node.name,
          `Declared size "${node.name}" has no active consumer.`,
          `Read "${node.name}" in an active shape, placement, limit, check, outcome or law, or remove its unused declaration.`,
        ),
      );
      continue;
    }
    if (candidate.kind === "control") {
      if (reportedCoords.has(candidate.nodeId)) continue;
      const node: ICoordNode = coordNodes[candidate.nodeId]!;
      if (node.publishedControl === undefined || node.hasConsumer) continue;
      reportedCoords.add(candidate.nodeId);
      const { name, segments } = node.publishedControl;
      if (settles(segments)) continue;
      items.push({ kind: "control", name, segments });
      warnings.push(
        unreadWarning(
          segments,
          name,
          `Public control "${name}" has no active consumer.`,
          `Connect "${name}" to an active joint, form, course travel, output, law or latch, or remove the unused control.`,
        ),
      );
      continue;
    }
    if (reportedCoords.has(candidate.nodeId)) continue;
    const node: ICoordNode = coordNodes[candidate.nodeId]!;
    if (
      node.kind !== "joint" ||
      node.reached ||
      node.drive === "passive" ||
      node.drive === "follower" ||
      settles(node.segments)
    )
      continue;
    reportedCoords.add(candidate.nodeId);
    items.push({ kind: "joint", name: node.name, segments: node.segments });
    warnings.push(
      unreadWarning(
        node.segments,
        node.name,
        `Articulated joint "${node.name}" is not reached by any control, law or loop and is not stated as passive.`,
        `Expose "${node.name}" as a control, couple it with a law or loop, or state drive: "passive".`,
      ),
    );
  }

  const value: IAutoMovieGeometryUnreadNames = { items };
  return warnings.length > 0
    ? { success: true, value, warnings }
    : { success: true, value };

  function createRootGivenScope(
    values: Readonly<Record<string, number>> | undefined,
  ): ISizeScope | null {
    if (values === undefined) return null;
    const keys: readonly string[] = Object.keys(values);
    if (keys.length === 0) return null;
    const own: Map<string, number> = new Map();
    for (const key of keys) {
      if (values[key] === undefined) continue;
      const id: number = addSizeNode(key, ["values", key], false);
      own.set(key, id);
    }
    return own.size > 0
      ? { parent: null, own, quantities: () => ({ values, units: input.units ?? {} }) }
      : null;
  }

  function addSizeNode(name: string, segments: Path, reportable: boolean): number {
    const id: number = sizeNodes.length;
    sizeNodes.push({ name, segments, reportable, consumed: false, deps: [] });
    if (reportable) candidates.push({ kind: "size", nodeId: id });
    return id;
  }

  function addCoordNode(
    kind: ICoordNode["kind"],
    name: string,
    segments: Path,
    drive?: Drive,
  ): number {
    const id: number = coordNodes.length;
    const hasConsumer: boolean =
      kind === "joint" || kind === "form" || kind === "import";
    coordNodes.push({
      kind,
      name,
      segments,
      ...(drive !== undefined ? { drive } : {}),
      hasConsumer,
      consumerDeps: [],
      reached: false,
      reachTargets: [],
    });
    if (kind === "joint") candidates.push({ kind: "joint", nodeId: id });
    return id;
  }

  function registerControlPublication(
    coordId: number,
    name: string,
    segments: Path,
  ): void {
    const node: ICoordNode = coordNodes[coordId]!;
    if (node.publishedControl === undefined) {
      node.publishedControl = { name, segments };
      if (node.kind === "channel" || node.kind === "share")
        candidates.push({ kind: "control", nodeId: coordId });
    }
  }

  function markSizeRead(scope: ISizeScope | null, name: string): void {
    const id: number | undefined = resolveSizeId(scope, name);
    if (id !== undefined) sizeNodes[id]!.consumed = true;
  }

  function resolveSizeId(scope: ISizeScope | null, name: string): number | undefined {
    for (let cur: ISizeScope | null = scope; cur !== null; cur = cur.parent) {
      if (cur.shadowed?.has(name)) return undefined;
      const hit: number | undefined = cur.own.get(name);
      if (hit !== undefined) return hit;
      if (cur.input !== undefined) return cur.input(name);
    }
    return undefined;
  }

  function readPayload(payload: unknown, scope: ISizeScope | null): void {
    if (payload === undefined || payload === null) return;
    collectExpressionDims(payload, (dim) => markSizeRead(scope, dim));
  }

  function enabled(expression: IAutoMoviePartUse["enabled"], scope: ISizeScope): boolean {
    if (expression === undefined) return true;
    if (typeof expression === "number") return expression === 1;
    ++occurrenceReads;
    readPayload(expression, scope);
    const quantities = scope.quantities?.();
    if (!quantities) return true;
    try {
      return evaluatePartExpression(expression, quantities.values, quantities.units, "") === 1;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      // Binding owns the finding. An unresolved copy ordinal may select this entry.
      return true;
    }
  }

  function readDrawing(
    form: NonNullable<IAutoMoviePartLeaf["drawing"]> |
      IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish.IForm, string>,
    scope: ISizeScope,
  ): void {
    if (form.type !== "finish") {
      readPayload(form, scope);
      return;
    }
    for (const body of form.bodies) {
      if (!enabled(body.enabled, scope)) continue;
      const { form: child, ...placement } = body;
      readPayload(placement, scope);
      readDrawing(child, scope);
    }
  }

  function testWhen(
    choices: Readonly<Record<string, string>>,
    when: When,
    place: Path,
  ): boolean {
    if (when === undefined) return true;
    return holdsChoice(choices, when, (fault) => {
      const finding = fault.finding("model.unread", place);
      // A declaration can be visited more than once, and its place says all of the fault.
      const key: string = JSON.stringify(finding.segments);
      if (toldConditions.has(key)) return;
      toldConditions.add(key);
      warnings.push({ ...finding, severity: "warning" });
    });
  }

  function visitUse(occurrence: {
    readonly use: IAutoMoviePartUse;
    readonly path: readonly string[];
    readonly at: Path;
    readonly sizeScope: ISizeScope | null;
    readonly choices: Readonly<Record<string, string>>;
    /** Seed of the occurrence around this one, from which an unseeded use derives its own. */
    readonly seed: () => number | undefined;
    /** Seed that this occurrence is given. It precedes every stated one and is used as it is. */
    readonly givenSeed?: () => number | undefined;
    readonly givenValues?: Readonly<Record<string, number>>;
    /** The names a reference receives that its model declares or hands on, bound ones included. */
    readonly givenNames?: ReadonlySet<string>;
    readonly passed?: () => IQuantities;
    readonly givenChoices?: Readonly<Record<string, string>>;
    readonly copy?: { readonly value: IAutoMoviePartCopy; readonly at: Path };
    /** Node of a name that this root of a referenced model receives. */
    readonly input?: (name: string) => number;
    readonly ownNodesOut?: Map<string, number>;
  }): IPartExports {
    const {
      use: original,
      path,
      at,
      sizeScope,
      choices: aroundChoices,
      seed: aroundSeed,
      givenValues,
      givenChoices,
      copy,
      input: received,
      ownNodesOut,
    } = occurrence;

    const assembly = !original.draw && original.part.type === "assembly" ? original.part : undefined;
    const use: IAutoMoviePartUse = assembly
      ? { ...original, draw: assembly.draw, bindings: assembly.bindings
          ? { ...assembly.bindings, ...original.bindings } : original.bindings }
      : original;
    const bindingPath = (name: string): Path => assembly?.bindings &&
      Object.hasOwn(assembly.bindings, name) && !Object.hasOwn(original.bindings ?? {}, name)
      ? [...at, "part", "bindings", name] : [...at, "bindings", name];
    const ownSeed = (): number | undefined =>
      occurrence.givenSeed?.() ?? copy?.value.seed ?? use.seed ?? use.draw?.seed;
    let derivedSeed: number | undefined;
    const seed = (): number | undefined => {
      const own: number | undefined = ownSeed();
      if (own !== undefined || derivedSeed !== undefined)
        return own ?? derivedSeed;
      const outer: number | undefined = aroundSeed();
      if (outer !== undefined)
        derivedSeed = deriveNumericSeed(outer, ...path);
      return derivedSeed;
    };

    const explicitChoices: Readonly<Record<string, string>> = mergeChoices(
      use.choices,
      copy?.value.choices,
      givenChoices,
    );

    const ownMap: Map<string, number> = new Map();
    const isRef: boolean = use.part.type === "reference";
    const selection = use.draw?.clauses?.length ? selectModelClauses(use.draw) : undefined;
    const selectedDraw = selection?.draw ?? use.draw;
    let fixedByOccurrence: Readonly<Record<string, number>> | undefined;
    /** The sizes that hold before the draw: stated, passed and bound ones. */
    function fixedValues(): Readonly<Record<string, number>> {
      if (fixedByOccurrence) return fixedByOccurrence;
      const passedValues = occurrence.passed?.().values;
      const fixed = { ...statedValues, ...passedValues };
      const outer = use.bindings && sizeScope?.quantities?.();
      if (outer && use.bindings)
        for (const [name, expression] of Object.entries(use.bindings)) {
          if (use.values?.[name] !== undefined || copy?.value.values?.[name] !== undefined ||
              givenValues?.[name] !== undefined || passedValues?.[name] !== undefined) continue;
          try {
            fixed[name] = evaluatePartExpression(expression, outer.values, outer.units, use.draw?.units[name]);
          } catch (error) {
            if (!(error instanceof RangeError)) throw error;
          }
        }
      return (fixedByOccurrence = fixed);
    }
    let resolved: IQuantities | undefined;
    function quantities(): IQuantities {
      if (resolved) return resolved;
      const passed = occurrence.passed?.();
      const fixed = fixedValues();
      const enclosing = isRef ? undefined : sizeScope?.quantities?.();
      const values: Record<string, number> = { ...enclosing?.values, ...fixed };
      const draw = use.draw;
      if (draw) {
        const answer = drawModel({
          ...draw, seed: seed(), fixed,
          ...(draw.choices && { choices: applyChoiceOverrides(draw.choices, explicitChoices) }),
        });
        for (const [name, value] of Object.entries(answer.value?.dimensions ?? {}))
          if (value !== undefined) values[name] = value;
      }
      resolved = {
        values,
        units: { ...enclosing?.units, ...passed?.units, ...draw?.units },
      };
      return resolved;
    }
    const localScope: ISizeScope = {
      quantities,
      parent: sizeScope,
      own: ownMap,
    };

    // Collect explicit values stated on the use/copy/given for draw option eligibility and active-size detection.
    const statedValues: Record<string, number> = {};
    const statedPlaces: Map<string, Path> = new Map();
    const recordStated = (
      source: Readonly<Partial<Record<string, number | undefined>>> | undefined,
      basePath: Path | null,
    ): void => {
      if (source === undefined) return;
      for (const [k, v] of Object.entries(source)) {
        if (v === undefined) continue;
        statedValues[k] = v;
        if (basePath !== null) statedPlaces.set(k, [...basePath, k]);
      }
    };
    recordStated(selectedDraw?.fixed, [...at, "draw", "fixed"]);
    recordStated(use.values, [...at, "values"]);
    if (copy !== undefined) recordStated(copy.value.values, [...copy.at, "values"]);
    recordStated(givenValues, null);

    /** Declared sizes that nothing here gives a value. The draw leaves them out. */
    const unsupplied: Set<string> = new Set();
    // Resolve active draw choices and active declared dimensions before discarding draw metadata.
    let activeChoices: Readonly<Record<string, string>> = aroundChoices;
    if (selectedDraw !== undefined) {
      const draw: IAutoMovieModelDraw = selectedDraw;
      const selectedOptions: {
        readonly axis: string;
        readonly name: string;
        readonly option: DrawOption;
      }[] = [];

      if (draw.choices !== undefined) {
        const mergedChoices =
          Object.keys(explicitChoices).length > 0
            ? applyChoiceOverrides(draw.choices, explicitChoices)
            : draw.choices;
        // Only an open axis reads the seed and the sizes of this occurrence.
        const open: boolean = hasOpenAxis(mergedChoices);
        if (open) ++occurrenceReads;
        const effectiveSeed: number | undefined = open ? seed() : undefined;
        const choiceDraw: IAutoMovieModelDraw = {
          ...draw,
          choices: mergedChoices,
          ...(effectiveSeed !== undefined ? { seed: effectiveSeed } : {}),
          fixed: open ? fixedValues() : statedValues,
        };
        const choiceErrors: Finding[] = [];
        const unavailable: Set<string> = new Set();
        const chosen = chooseModelOptions(
          choiceDraw,
          (kind, name) =>
            createRandom(
              deriveSeed(String(effectiveSeed), draw.family, kind, name),
            ).float(0),
          choiceErrors,
          unavailable,
        );
        const nextChoices: Record<string, string> = { ...aroundChoices };
        for (const [axis, entry] of chosen) {
          nextChoices[axis] = entry.name;
          selectedOptions.push({ axis, name: entry.name, option: entry.option });
        }
        activeChoices = nextChoices;
      }

      // Build active option maps for this resolved variant without reading inactive options.
      const activeLimits: Map<string, DrawLimit> = new Map();
      const activeLaws: Map<string, DrawLaw> = new Map();
      const optionDeclaredPath: Map<string, Path> = new Map();
      const optionValues: Set<string> = new Set();
      for (const [k, lim] of Object.entries(draw.limits ?? {}))
        if (lim !== undefined) activeLimits.set(k, lim);
      for (const [k, law] of Object.entries(draw.laws ?? {}))
        if (law !== undefined) activeLaws.set(k, law);
      for (const { axis, name: optName, option } of selectedOptions) {
        const optPath: Path = [...at, "draw", "choices", axis, "options", optName];
        for (const group of [option.fixed, option.figures, option.bands])
          for (const [k, v] of Object.entries(group ?? {}))
            if (v !== undefined) optionValues.add(k);
        for (const [k, v] of Object.entries(option.fixed ?? {})) {
          if (v !== undefined && !optionDeclaredPath.has(k))
            optionDeclaredPath.set(k, [...optPath, "fixed", k]);
        }
        for (const [k, v] of Object.entries(option.figures ?? {})) {
          if (v !== undefined && !optionDeclaredPath.has(k))
            optionDeclaredPath.set(k, [...optPath, "figures", k]);
        }
        for (const [k, v] of Object.entries(option.bands ?? {})) {
          if (v !== undefined && !optionDeclaredPath.has(k))
            optionDeclaredPath.set(k, [...optPath, "bands", k]);
        }
        for (const [k, lim] of Object.entries(option.limits ?? {})) {
          if (lim !== undefined) {
            activeLimits.set(k, lim);
            if (!optionDeclaredPath.has(k))
              optionDeclaredPath.set(k, [...optPath, "limits", k]);
          }
        }
        for (const [k, law] of Object.entries(option.laws ?? {})) {
          if (law !== undefined) {
            activeLaws.set(k, law);
            if (!optionDeclaredPath.has(k))
              optionDeclaredPath.set(k, [...optPath, "laws", k]);
          }
        }
      }

      // Only dimensions actively supplied or bounded in this variant enter the size graph;
      // entries present solely in a shared `draw.units` table for other variants are excluded.
      const activeDims: Set<string> = new Set();
      for (const dim of Object.keys(draw.units)) {
        // A limit bounds a value and gives none, and a row about a size without one is left out.
        if (
          Object.hasOwn(statedValues, dim) ||
          occurrence.givenNames?.has(dim) ||
          activeLaws.has(dim) ||
          draw.bands?.[dim] !== undefined ||
          optionValues.has(dim) ||
          Object.hasOwn(draw.wearer ?? {}, dim) ||
          Object.hasOwn(use.bindings ?? {}, dim)
        )
          activeDims.add(dim);
        else unsupplied.add(dim);
        const declPath: Path | undefined = activeDrawDimensionPath(
          draw,
          dim,
          at,
          optionDeclaredPath,
          use.bindings,
          statedPlaces,
          givenValues,
        );
        if (declPath === undefined) {
          // A referenced model takes this size from its use, so its laws and reads link to that.
          if (received !== undefined) ownMap.set(dim, received(dim));
          continue;
        }
        // Uses share an analysis by the names they hand on, whether stated or bound.
        const given: boolean = occurrence.givenNames?.has(dim) ??
          (givenValues !== undefined && Object.hasOwn(givenValues, dim));
        const reportable: boolean =
          !given || hasLocalDrawDeclaration(draw, dim, optionDeclaredPath);
        const path: Path = declPath[at.length] === "bindings" ? bindingPath(dim)
          : selection && declPath[at.length] === "draw"
          ? [...at, "draw", ...selection.source(declPath.slice(at.length + 1))]
          : declPath;
        const id: number = addSizeNode(dim, path, reportable);
        ownMap.set(dim, id);
      }

      // Limits count as consumers (both the bounded dimension and any named bound dimension).
      for (const [dim, limit] of activeLimits) {
        const dimId: number | undefined = ownMap.get(dim);
        if (dimId !== undefined) sizeNodes[dimId]!.consumed = true;
        if (typeof limit.minimum === "string") {
          const boundId: number | undefined = ownMap.get(limit.minimum);
          if (boundId !== undefined) sizeNodes[boundId]!.consumed = true;
        }
        if (typeof limit.maximum === "string") {
          const boundId: number | undefined = ownMap.get(limit.maximum);
          if (boundId !== undefined) sizeNodes[boundId]!.consumed = true;
        }
      }

      // Active constraint rows count as checks consuming every participating nonzero term.
      for (const row of prepareModelRows(draw)) {
        if (!row?.entries?.every(([name]) => activeDims.has(name))) continue;
        for (const [termDim] of row.entries) {
          const termId: number | undefined = ownMap.get(termDim);
          if (termId !== undefined) sizeNodes[termId]!.consumed = true;
        }
      }

      // Draw laws create directed dependency edges: consuming `target` demands its inputs.
      for (const [target, law] of activeLaws) {
        const targetId: number | undefined = ownMap.get(target);
        if (targetId === undefined) continue;
        const targetNode: ISizeNode = sizeNodes[targetId]!;
        collectDrawLawDims(law, (depDim) => {
          if (depDim === target) return;
          const depId: number | undefined = ownMap.get(depDim);
          if (depId !== undefined) targetNode.deps.push(depId);
        });
      }
    }

    // Bindings on this use create (or attach to) local size nodes with edges to the enclosing scope.
    if (use.bindings !== undefined) {
      for (const [name, expr] of Object.entries(use.bindings)) {
        let nodeId: number | undefined = ownMap.get(name);
        if (nodeId === undefined) {
          nodeId = addSizeNode(name, bindingPath(name), true);
          ownMap.set(name, nodeId);
        }
        const targetNode: ISizeNode = sizeNodes[nodeId]!;
        collectExpressionDims(expr, (depDim) => {
          const depId: number | undefined = resolveSizeId(sizeScope, depDim);
          if (depId !== undefined) targetNode.deps.push(depId);
        });
      }
    }

    // Explicit `use.values` entries not already declared in `draw.units` or `bindings`.
    if (use.values !== undefined) {
      for (const [name, val] of Object.entries(use.values)) {
        if (val === undefined || ownMap.has(name)) continue;
        // A replacement draw can remove the target's units table. Its
        // overridden default still forwards reads to the occurrence, just
        // as it does in the draw loop, but is not a second unused input.
        const nodeId: number = addSizeNode(name, [...at, "values", name], !occurrence.givenNames?.has(name));
        ownMap.set(name, nodeId);
      }
    }

    // Explicit `copy.values` entries not already declared on this use.
    if (copy?.value.values !== undefined) {
      for (const [name, val] of Object.entries(copy.value.values)) {
        if (val === undefined || ownMap.has(name)) continue;
        const nodeId: number = addSizeNode(name, [...copy.at, "values", name], true);
        ownMap.set(name, nodeId);
      }
    }

    if (received !== undefined) {
      // A received size replaces the one that the root states, however the root states it.
      for (const [name, nodeId] of ownMap) {
        const inputId: number = received(name);
        if (inputId !== nodeId) sizeNodes[nodeId]!.deps.push(inputId);
      }
      // A reference at the root of a model hands on every name that the model receives.
      if (isRef)
        for (const name of occurrence.givenNames ?? [])
          if (!ownMap.has(name)) ownMap.set(name, received(name));
    }

    if (ownNodesOut !== undefined) {
      for (const [name, nodeId] of ownMap) ownNodesOut.set(name, nodeId);
    }

    // A receiving bound reads the enclosing draw before any filling override.
    if (use.share !== undefined) readPayload(use.share, sizeScope);
    if (use.slot) {
      const bound = (payload: unknown): void => {
        if (payload !== undefined) collectExpressionDims(payload, (name) => {
          const id = resolveSizeId(sizeScope, name) ?? ownMap.get(name);
          if (id !== undefined) sizeNodes[id]!.consumed = true;
        });
      };
      for (const prior of use.slot.prior ?? []) bound(prior.demand.maxSize);
      bound(use.slot.demand?.maxSize);
    }
    if (copy === undefined && use.course !== undefined)
      readPayload(use.course, sizeScope);

    // Build effective inner scope (shadowing `course.ordinal` when present).
    const ordinal: string | undefined =
      copy === undefined ? use.course?.ordinal : undefined;
    const innerScope: ISizeScope =
      ordinal !== undefined
        ? { parent: localScope, own: new Map(), quantities, shadowed: new Set([ordinal]) }
        : localScope;

    const { part } = use;
    if (part.type === "reference") {
      return visitReference({
        refId: part.id,
        at,
        // Binding hands on the sizes that have a value.
        bridgeOwn: unsupplied.size === 0
          ? ownMap
          : new Map([...ownMap].filter(([name]) => !unsupplied.has(name))),
        passed: quantities,
        givenValues: statedValues,
        givenChoices: use.draw ? activeChoices : explicitChoices,
        replacesDraw: use.draw !== undefined,
        ownSeed,
        seed,
      });
    }
    if (part.type === "leaf")
      return visitLeaf(part, [...at, "part"], innerScope, activeChoices);
    if (part.type === "frame")
      return visitFrame(part, [...at, "part"], innerScope, activeChoices);
    if (part.type === "import")
      return visitImport(part, [...at, "part"], innerScope, activeChoices);
    // Count findings belong to binding. Inspect exactly the names that survive it.
    return visitAssembly(expandPartGroups(part), path,
      [...at, "part"], innerScope, activeChoices, seed);
  }

  function visitReference(params: {
    readonly refId: string;
    readonly at: Path;
    readonly replacesDraw: boolean;
    readonly bridgeOwn: ReadonlyMap<string, number>;
    readonly passed: () => IQuantities;
    readonly givenValues: Readonly<Record<string, number>>;
    readonly givenChoices: Readonly<Record<string, string>>;
    /** Seed that the occurrence states or is given, without a derived one. */
    readonly ownSeed: () => number | undefined;
    readonly seed: () => number | undefined;
  }): IPartExports {
    const { refId, bridgeOwn, givenValues, givenChoices, ownSeed, seed } = params;
    let target = declarations.get(refId);
    if (target === undefined) {
      target = refId === "" ? null : (input.resolve?.(refId) ?? null);
      declarations.set(refId, target);
    }
    if (target === null || activeRefs.has(refId)) {
      // What an unknown or enclosing model does with the names is not known here. An unknown one
      // is unknown everywhere, but another one is cut off only inside itself.
      if (target !== null) ++occurrenceReads;
      for (const nodeId of bridgeOwn.values()) sizeNodes[nodeId]!.consumed = true;
      return EMPTY_EXPORTS;
    }

    // The names that the model declares and receives decide which of its rows are active.
    // A model that is itself a reference hands the others on, where they decide the same.
    if (params.replacesDraw)
      target = { ...target, draw: undefined, part: target.part.type === "assembly"
        ? { ...target.part, draw: undefined, bindings: undefined } : target.part };
    const targetDraw = target.draw ?? (target.part.type === "assembly" ? target.part.draw : undefined);
    const units = targetDraw?.units ?? {};
    const handsOn: boolean = target.part.type === "reference";
    const givenNames: ReadonlySet<string> = new Set(
      [...bridgeOwn.keys()]
        .filter((name) => handsOn || params.replacesDraw || Object.hasOwn(units, name))
        .sort(compareCodeUnits),
    );
    const memoKey: string = JSON.stringify([
      refId, params.replacesDraw, serializeChoiceKey(givenChoices), ...givenNames,
    ]);
    let analysis: IRefAnalysis | undefined = refMemo.get(memoKey);
    if (analysis === undefined) {
      if (visitedRefs.has(refId)) revisited = true;
      visitedRefs.add(refId);
      activeRefs.add(refId);
      const seeded: boolean = target.seed !== undefined || targetDraw?.seed !== undefined;
      try {
        const before = occurrenceReads;
        const targetAt: Path = ["references", refId, "root"];
        const inputs: Map<string, number> = new Map();
        const received = (name: string): number => {
          let id: number | undefined = inputs.get(name);
          if (id === undefined) {
            id = addSizeNode(name, [...targetAt, "values", name], false);
            inputs.set(name, id);
          }
          return id;
        };
        const exports: IPartExports = visitUse({
          use: target,
          path: [refId],
          at: targetAt,
          // Binding reads the root of the model with the sizes that its use hands on.
          sizeScope: { parent: null, own: inputs, quantities: params.passed, input: received },
          choices: params.replacesDraw ? givenChoices : {},
          seed: () => undefined,
          // Binding hands on the seed itself. A seeded model gives way only to a stated one.
          givenSeed: seeded ? ownSeed : seed,
          givenValues,
          givenNames,
          givenChoices,
          passed: params.passed,
          input: received,
        });
        analysis = { inputs, exports };
        if (before === occurrenceReads) refMemo.set(memoKey, analysis);
      } finally {
        activeRefs.delete(refId);
      }
    }

    // Link the sizes that this occurrence passes to those that the referenced model takes.
    for (const [name, bridgeId] of bridgeOwn) {
      const targetInputId: number | undefined = analysis.inputs.get(name);
      if (targetInputId !== undefined)
        sizeNodes[targetInputId]!.deps.push(bridgeId);
    }
    return analysis.exports;
  }

  function visitLeaf(
    leaf: IAutoMoviePartLeaf,
    at: Path,
    scope: ISizeScope,
    choices: Readonly<Record<string, string>>,
  ): IPartExports {
    readPayload(leaf.element, scope);
    readPayload(leaf.rising, scope);
    for (const [portName, port] of Object.entries(leaf.ports)) {
      if (!testWhen(choices, port.when, [...at, "ports", portName])) continue;
      readPayload(port, scope);
    }
    if (leaf.drawing !== undefined) readDrawing(leaf.drawing, scope);
    const sites: Map<string, string> = new Map();
    if (leaf.sites !== undefined) {
      for (const [siteName, site] of Object.entries(leaf.sites)) {
        const siteWhen: When = (site as { readonly when?: When }).when;
        if (!testWhen(choices, siteWhen, [...at, "sites", siteName])) continue;
        readPayload(site, scope);
        sites.set(siteName, "root");
      }
    }
    if (leaf.boundaries !== undefined) readPayload(leaf.boundaries, scope);
    if (leaf.yields !== undefined) readPayload(leaf.yields, scope);
    if (leaf.layers !== undefined) {
      for (let i: number = 0; i < leaf.layers.length; ++i) {
        const layer = leaf.layers[i]!;
        const layerWhen: When = (layer as { readonly when?: When }).when;
        if (!testWhen(choices, layerWhen, [...at, "layers", i])) continue;
        readPayload(layer, scope);
      }
    }
    if (leaf.flight !== undefined) readPayload(leaf.flight, scope);

    const controls: Map<string, number> = new Map();
    if (leaf.form !== undefined) {
      readPayload(leaf.form, scope);
      const ctrlName: string = leaf.form.control;
      const coordId: number = addCoordNode(
        "form",
        ctrlName,
        [...at, "form", "control"],
      );
      registerControlPublication(coordId, ctrlName, [...at, "form", "control"]);
      controls.set(ctrlName, coordId);
    }
    return { controls, sites };
  }

  function visitFrame(
    frame: IAutoMoviePartFrameOnly,
    at: Path,
    scope: ISizeScope,
    choices: Readonly<Record<string, string>>,
  ): IPartExports {
    for (const [portName, port] of Object.entries(frame.ports)) {
      if (!testWhen(choices, port.when, [...at, "ports", portName])) continue;
      readPayload(port.frame, scope);
      if (port.fit !== undefined) readPayload(port.fit, scope);
    }
    const sites: Map<string, string> = new Map();
    if (frame.sites !== undefined) {
      for (const [siteName, site] of Object.entries(frame.sites)) {
        const siteWhen: When = (site as { readonly when?: When }).when;
        if (!testWhen(choices, siteWhen, [...at, "sites", siteName])) continue;
        readPayload(site, scope);
        sites.set(siteName, "root");
      }
    }
    return { controls: EMPTY_MAP, sites };
  }

  function visitImport(
    imported: IAutoMoviePartImport,
    at: Path,
    scope: ISizeScope,
    choices: Readonly<Record<string, string>>,
  ): IPartExports {
    for (const [portName, port] of Object.entries(imported.ports)) {
      if (!testWhen(choices, port.when, [...at, "ports", portName])) continue;
      readPayload(port.frame, scope);
      if (port.fit !== undefined) readPayload(port.fit, scope);
    }
    const sites: Map<string, string> = new Map();
    if (imported.sites !== undefined) {
      for (const [siteName, site] of Object.entries(imported.sites)) {
        if (!testWhen(choices, site.when, [...at, "sites", siteName])) continue;
        readPayload(site, scope);
        sites.set(siteName, "root");
      }
    }
    if (imported.boundaries !== undefined) readPayload(imported.boundaries, scope);
    const controls: Map<string, number> = new Map();
    if (imported.controls !== undefined) {
      for (const ctrlName of Object.keys(imported.controls)) {
        const coordId: number = addCoordNode(
          "import",
          ctrlName,
          [...at, "controls", ctrlName],
        );
        registerControlPublication(coordId, ctrlName, [...at, "controls", ctrlName]);
        controls.set(ctrlName, coordId);
      }
    }
    return { controls, sites };
  }

  function visitAssembly(
    assembly: IAutoMoviePartAssembly,
    path: readonly string[],
    at: Path,
    scope: ISizeScope,
    choices: Readonly<Record<string, string>>,
    seed: () => number | undefined,
  ): IPartExports {
    // Collect active base clauses and active variants in declaration order, preserving exact paths.
    let activeBase: string = assembly.base;
    let activeBalance: IAutoMoviePartAssembly["balance"] = assembly.balance;
    const uses = new Map<string, IJoinedEntry<IAutoMoviePartUse>>();
    const joins: Map<string, IJoinedEntry<JoinSpec>> = new Map();
    const controlSpecs: Map<string, IJoinedEntry<IAutoMoviePartAssembly.Control>> = new Map();
    const siteSpecs: Map<
      string,
      IJoinedEntry<IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>
    > = new Map();
    const webs: IJoinedEntry<IAutoMoviePartAssembly["webs"] extends Readonly<Record<string, infer W>> | undefined ? W : never>[] = [];
    const lines: IJoinedEntry<IAutoMoviePartAssembly["lines"] extends Readonly<Record<string, infer L>> | undefined ? L : never>[] = [];
    const lights: IJoinedEntry<IAutoMoviePartAssembly["lights"] extends Readonly<Record<string, infer T>> | undefined ? T : never>[] = [];
    const bands: IJoinedEntry<IAutoMoviePartAssembly["bands"] extends Readonly<Record<string, infer B>> | undefined ? B : never>[] = [];
    const seams: IJoinedEntry<NonNullable<IAutoMoviePartAssembly["seams"]>[number]>[] = [];
    const guides: IJoinedEntry<NonNullable<IAutoMoviePartAssembly["guides"]>[number]>[] = [];
    const outputs: IJoinedEntry<IAutoMoviePartOutput>[] = [];
    const rigs: IJoinedEntry<IAutoMovieModelRig>[] = [];

    const ingestClauses = (
      source: Pick<
        IAutoMoviePartAssembly,
        | "uses"
        | "joins"
        | "ports"
        | "boundaries"
        | "controls"
        | "sites"
        | "webs"
        | "lines"
        | "lights"
        | "bands"
        | "seams"
        | "guides"
        | "outputs"
        | "rig"
      >,
      sourceAt: Path,
    ): void => {
      for (const [key, use] of Object.entries(source.uses))
        uses.set(key, { value: use, path: [...sourceAt, "uses", key] });
      for (const [k, j] of Object.entries(source.joins ?? {})) {
        if (!testWhen(choices, j.when, [...sourceAt, "joins", k])) continue;
        joins.set(k, { value: j, path: [...sourceAt, "joins", k] });
      }
      for (const field of ["ports", "boundaries"] as const)
        for (const [name, ref] of Object.entries(source[field] ?? {}))
          if (ref.enabled !== undefined && testWhen(choices, ref.when, [...sourceAt, field, name]))
            readPayload(ref.enabled, scope);
      for (const [k, c] of Object.entries(source.controls ?? {})) {
        if (!testWhen(choices, c.when, [...sourceAt, "controls", k])) continue;
        if (enabled(c.enabled, scope))
          controlSpecs.set(k, { value: c, path: [...sourceAt, "controls", k] });
      }
      for (const [k, s] of Object.entries(source.sites ?? {})) {
        if (!testWhen(choices, s.when, [...sourceAt, "sites", k])) continue;
        if (enabled(s.enabled, scope))
          siteSpecs.set(k, { value: s, path: [...sourceAt, "sites", k] });
      }
      for (const [k, w] of Object.entries(source.webs ?? {})) {
        const wWhen: When = (w as { readonly when?: When }).when;
        if (!testWhen(choices, wWhen, [...sourceAt, "webs", k])) continue;
        webs.push({ value: w, path: [...sourceAt, "webs", k] });
      }
      for (const [k, l] of Object.entries(source.lines ?? {})) {
        const lWhen: When = (l as { readonly when?: When }).when;
        if (!testWhen(choices, lWhen, [...sourceAt, "lines", k])) continue;
        lines.push({ value: l, path: [...sourceAt, "lines", k] });
      }
      for (const [k, lt] of Object.entries(source.lights ?? {})) {
        const ltWhen: When = (lt as { readonly when?: When }).when;
        if (!testWhen(choices, ltWhen, [...sourceAt, "lights", k])) continue;
        lights.push({ value: lt, path: [...sourceAt, "lights", k] });
      }
      for (const [k, b] of Object.entries(source.bands ?? {})) {
        const bWhen: When = (b as { readonly when?: When }).when;
        if (!testWhen(choices, bWhen, [...sourceAt, "bands", k])) continue;
        if (!("use" in b) || enabled(b.enabled, scope))
          bands.push({ value: b, path: [...sourceAt, "bands", k] });
      }
      for (let i: number = 0; i < (source.seams?.length ?? 0); ++i) {
        const s = source.seams![i]!;
        if (!testWhen(choices, s.when, [...sourceAt, "seams", i])) continue;
        seams.push({ value: s, path: [...sourceAt, "seams", i] });
      }
      for (let i: number = 0; i < (source.guides?.length ?? 0); ++i) {
        const g = source.guides![i]!;
        if (!testWhen(choices, g.when, [...sourceAt, "guides", i])) continue;
        guides.push({ value: g, path: [...sourceAt, "guides", i] });
      }
      for (let i: number = 0; i < (source.outputs?.length ?? 0); ++i) {
        const o = source.outputs![i]!;
        if (!testWhen(choices, o.when, [...sourceAt, "outputs", i])) continue;
        outputs.push({ value: o, path: [...sourceAt, "outputs", i] });
      }
      if (source.rig !== undefined)
        rigs.push({
          value: source.rig as IAutoMovieModelRig,
          path: [...sourceAt, "rig"],
        });
    };

    ingestClauses(assembly, at);
    if (assembly.variants !== undefined) {
      for (let i: number = 0; i < assembly.variants.length; ++i) {
        const variant = assembly.variants[i]!;
        const vPath: Path = [...at, "variants", i];
        if (!testWhen(choices, variant.when, vPath)) continue;
        if (variant.base !== undefined) activeBase = variant.base;
        if (variant.balance !== undefined) activeBalance = variant.balance;
        ingestClauses(
          {
            uses: variant.uses ?? {},
            joins: variant.joins ?? EMPTY_JOINS,
            ports: variant.ports,
            boundaries: variant.boundaries,
            ...(variant.controls !== undefined ? { controls: variant.controls } : {}),
            ...(variant.sites !== undefined ? { sites: variant.sites } : {}),
            ...(variant.webs !== undefined ? { webs: variant.webs } : {}),
            ...(variant.lines !== undefined ? { lines: variant.lines } : {}),
            ...(variant.lights !== undefined ? { lights: variant.lights } : {}),
            ...(variant.bands !== undefined ? { bands: variant.bands } : {}),
            ...(variant.seams !== undefined ? { seams: variant.seams } : {}),
            ...(variant.guides !== undefined ? { guides: variant.guides } : {}),
            ...(variant.outputs !== undefined ? { outputs: variant.outputs } : {}),
            ...(variant.rig !== undefined ? { rig: variant.rig } : {}),
          },
          vPath,
        );
      }
    }

    // Read assembly-level scalar & payload expressions.
    if (assembly.totalKg !== undefined) readPayload(assembly.totalKg, scope);
    for (const bend of assembly.bends ?? [])
      if (bend.form === "free") readPayload(bend.bend, scope);
    if (activeBalance?.offset !== undefined) readPayload(activeBalance.offset, scope);
    if (assembly.flight !== undefined && !("use" in assembly.flight))
      readPayload(assembly.flight, scope);
    for (const w of webs) readPayload(w.value, scope);
    for (const l of lines) readPayload(l.value, scope);
    for (const lt of lights) readPayload(lt.value, scope);
    for (const b of bands) {
      if (!("use" in b.value)) readPayload(b.value, scope);
    }
    for (const s of seams) readPayload(s.value, scope);
    for (const g of guides) readPayload(g.value, scope);
    for (const o of outputs) readPayload(o.value, scope);

    // Visit active child uses once, keyed copies once per set of choices and of stated names.
    const absentUses: Set<string> = new Set();
    const childExports: Map<string, IPartExports> = new Map();
    const childCopyExports: Map<string, Map<string, IPartExports>> = new Map();
    const courseTravelDrivers: string[] = [];
    const publishedChainControls: { readonly name: string; readonly coordId: number; readonly path: Path }[] = [];

    for (const [useName, { value: childUse, path: useAt }] of uses) {
      const stands = testWhen(choices, childUse.when, useAt) && enabled(childUse.enabled, scope);
      if (!stands || (childUse.copies?.length === 0 && childUse.course === undefined)) {
        absentUses.add(useName);
        continue;
      }
      if (childUse.copies !== undefined) {
        const perCopy: Map<string, IPartExports> = new Map();
        const visitedGroups: Map<
          string,
          {
            readonly exports: IPartExports;
            readonly ownNodes: ReadonlyMap<string, number>;
          }
        > = new Map();
        let firstExports: IPartExports = EMPTY_EXPORTS;
        for (let i: number = 0; i < childUse.copies.length; ++i) {
          const copyEntry: IAutoMoviePartCopy = childUse.copies[i]!;
          const copyAt: Path = [...useAt, "copies", i];
          if (copyEntry.frame !== undefined) readPayload(copyEntry.frame, scope);
          const statedNames: readonly string[] = Object.entries(copyEntry.values ?? {})
            .filter(([, value]) => value !== undefined)
            .map(([name]) => name)
            .sort(compareCodeUnits);
          const groupKey: string = JSON.stringify([
            serializeChoiceKey(copyEntry.choices), ...statedNames,
          ]);
          let copyGroup = visitedGroups.get(groupKey);
          if (copyGroup === undefined) {
            if (i > 0) revisited = true;
            const ownNodes: Map<string, number> = new Map();
            const before = occurrenceReads;
            const copyExports: IPartExports = visitUse({
              use: childUse,
              path: [...path, `${useName}[${copyEntry.key}]`],
              at: useAt,
              sizeScope: scope,
              choices,
              seed,
              copy: { value: copyEntry, at: copyAt },
              ownNodesOut: ownNodes,
            });
            copyGroup = { exports: copyExports, ownNodes };
            if (before === occurrenceReads) visitedGroups.set(groupKey, copyGroup);
          } else {
            // The first copy of the group stated the same names, so each has a node there.
            // A value of this copy is read where that node is.
            for (const name of statedNames) {
              const valueId: number = addSizeNode(name, [...copyAt, "values", name], true);
              sizeNodes[copyGroup.ownNodes.get(name)!]!.deps.push(valueId);
            }
          }
          perCopy.set(copyEntry.key, copyGroup.exports);
          if (i === 0) firstExports = copyGroup.exports;
        }
        childCopyExports.set(useName, perCopy);
        childExports.set(useName, firstExports);
      } else {
        const childResult: IPartExports = visitUse({
          use: childUse,
          path: [...path, useName],
          at: useAt,
          sizeScope: scope,
          choices,
          seed,
        });
        childExports.set(useName, childResult);
        if (childUse.course !== undefined) {
          const travelBy: unknown = (
            childUse.course as { readonly travels?: { readonly by?: unknown } }
          ).travels?.by;
          if (typeof travelBy === "string") courseTravelDrivers.push(travelBy);
          const chain = (
            childUse.course as {
              readonly chain?: {
                readonly joint?: { readonly type: string; readonly drive?: Drive };
                readonly control?: string;
              };
            }
          ).chain;
          if (
            chain?.joint !== undefined &&
            (chain.joint.type === "hinge" || chain.joint.type === "slide")
          ) {
            const chainDrive: Drive = chain.joint.drive ?? "independent";
            const jointPath: Path = [...useAt, "course", "chain", "joint"];
            const coordId: number = addCoordNode(
              "joint",
              `${useName}.chain`,
              jointPath,
              chainDrive,
            );
            if (chain.control !== undefined) {
              registerControlPublication(
                coordId,
                chain.control,
                [...useAt, "course", "chain", "control"],
              );
              publishedChainControls.push({
                name: chain.control,
                coordId,
                path: [...useAt, "course", "chain", "control"],
              });
            }
          }
        }
      }
    }

    for (const { value: rig } of rigs) {
      const { symmetries, ...others } = rig;
      readPayload(others, scope);
      for (const row of symmetries ?? []) {
        const { enabled: guard, sameParts, values, ...payload } = row as IAutoMoviePartAssembly.ISymmetry;
        if (!enabled(guard, scope)) continue;
        if (sameParts) {
          const [left, right] = sameParts;
          if (absentUses.has(left) || absentUses.has(right) ||
              !samePartInputs(uses.get(left)?.value, uses.get(right)?.value)) continue;
        }
        readPayload(payload, scope);
        for (const entry of values) {
          if (!("enabled" in entry)) readPayload(entry, scope);
          else if (enabled(entry.enabled, scope)) {
            const { enabled: _enabled, ...value } = entry;
            readPayload(value, scope);
          }
        }
      }
    }

    // Register active joins and build local rigid-link tree for loop reachability.
    const localJoinCoords: Map<string, number> = new Map();
    const activeJoinEntries: { readonly name: string; readonly join: JoinSpec; readonly path: Path }[] = [];
    for (const [joinName, entry] of joins) {
      const { value: join, path: joinPath } = entry;
      if (absentUses.has(join.from.use) || absentUses.has(join.to.use)) continue;
      if (join.type !== "fixed") readPayload(join, scope);
      activeJoinEntries.push({ name: joinName, join, path: joinPath });
      if (join.type !== "fixed") {
        const drive: Drive = join.drive ?? "independent";
        const coordId: number = addCoordNode("joint", joinName, joinPath, drive);
        localJoinCoords.set(joinName, coordId);
      }
    }

    // Register local rig channels declared on this assembly (base + active variants).
    const localChannelCoords: Map<string, number> = new Map();
    for (const { value: rig, path: rigPath } of rigs) {
      const channels = rig.channels ?? [];
      for (let i: number = 0; i < channels.length; ++i) {
        const chId: string = channels[i]!.id;
        if (!chId || localChannelCoords.has(chId)) continue;
        const coordId: number = addCoordNode(
          "channel",
          chId,
          [...rigPath, "channels", i],
        );
        localChannelCoords.set(chId, coordId);
      }
    }

    // Resolve public controls exported by this assembly.
    const exportedControls: Map<string, number> = new Map();
    for (const item of publishedChainControls)
      exportedControls.set(item.name, item.coordId);

    for (const [ctrlName, entry] of controlSpecs) {
      const { value: spec, path: ctrlPath } = entry;
      if ("joint" in spec) {
        const coordId: number | undefined = localJoinCoords.get(spec.joint);
        if (coordId === undefined) continue;
        registerControlPublication(coordId, ctrlName, ctrlPath);
        exportedControls.set(ctrlName, coordId);
      } else if ("channel" in spec) {
        const coordId: number | undefined = localChannelCoords.get(spec.channel);
        if (coordId === undefined) continue;
        registerControlPublication(coordId, ctrlName, ctrlPath);
        exportedControls.set(ctrlName, coordId);
      } else {
        if (absentUses.has(spec.use)) continue;
        const childMap: IPartExports | undefined =
          spec.key !== undefined
            ? childCopyExports.get(spec.use)?.get(spec.key)
            : childExports.get(spec.use);
        const targetId: number | undefined = childMap?.controls.get(spec.name);
        if (targetId === undefined) continue;
        // Forwarded alias points to the child's underlying coordinate without overwriting
        // the child's own declaration path.
        registerControlPublication(targetId, ctrlName, ctrlPath);
        exportedControls.set(ctrlName, targetId);
      }
    }

    // Build local rig shares (each share maps to its participating coordinates).
    const localShareCoords: Map<string, number> = new Map();
    const resolveLocalCoordinate = (name: string): number | undefined =>
      localShareCoords.get(name) ??
      localJoinCoords.get(name) ??
      localChannelCoords.get(name) ??
      exportedControls.get(name);

    for (const { value: rig, path: rigPath } of rigs) {
      const shares = rig.shares ?? [];
      for (let i: number = 0; i < shares.length; ++i) {
        const shareName: string = shares[i]!.id;
        if (!shareName || localShareCoords.has(shareName)) continue;
        const shareId: number = addCoordNode(
          "share",
          shareName,
          [...rigPath, "shares", i],
        );
        localShareCoords.set(shareName, shareId);
      }
    }
    for (const { value: rig } of rigs) {
      for (const share of rig.shares ?? []) {
        const shareId: number | undefined = localShareCoords.get(share.id);
        if (shareId === undefined) continue;
        const shareNode: ICoordNode = coordNodes[shareId]!;
        for (const part of share.parts) {
          const partId: number | undefined = resolveLocalCoordinate(part.coordinate.of);
          if (partId === undefined) continue;
          // If any part has a consumer, the share has a consumer; if the share is reached, its parts are reached.
          coordNodes[partId]!.consumerDeps.push(shareId);
          shareNode.reachTargets.push(partId);
        }
      }
    }

    // A bend consumes its driver even if no separate rig row names it.
    for (const bend of assembly.bends ?? []) {
      const name = bend.form === "free" ? bend.bend.by?.coordinate.of : bend.by;
      const driver = name === undefined ? undefined : resolveLocalCoordinate(name);
      if (driver !== undefined) coordNodes[driver]!.hasConsumer = true;
    }
    for (const { value: line } of lines) {
      if (!line.tension) continue;
      const leader = localJoinCoords.get(line.tension.leader);
      const follower = localJoinCoords.get(line.tension.follower);
      if (leader !== undefined && follower !== undefined) {
        coordNodes[leader]!.hasConsumer = true;
        coordNodes[leader]!.reachTargets.push(follower);
      }
    }

    // Course travel drivers are real consumers of their coordinate.
    for (const driverName of courseTravelDrivers) {
      const driverId: number | undefined = resolveLocalCoordinate(driverName);
      if (driverId !== undefined) coordNodes[driverId]!.hasConsumer = true;
    }

    // Assembly outputs are real consumers of their channel.
    for (const { value: output } of outputs) {
      const chId: number | undefined =
        localChannelCoords.get(output.channel) ?? exportedControls.get(output.channel);
      if (chId !== undefined) coordNodes[chId]!.hasConsumer = true;
    }

    // Build local kinematic link tree (for `loop` coupling reachability).
    const { linkOfUse, linkParent, linkJoint } = buildLocalLinkTree(
      activeBase,
      activeJoinEntries,
      localJoinCoords,
    );
    const exportedSites: Map<string, string> = new Map();
    for (const [siteName, entry] of siteSpecs) {
      const ref = entry.value;
      if (absentUses.has(ref.use)) continue;
      const useKey: string = "key" in ref && ref.key !== undefined ? `${ref.use}[${ref.key}]` : ref.use;
      const link: string | undefined = linkOfUse.get(useKey) ?? linkOfUse.get(ref.use);
      if (link !== undefined) exportedSites.set(siteName, link);
    }

    const resolveLoopEndLink = (name: string): string | undefined => {
      const joinLink: string | undefined = localJoinCoords.has(name) ? name : undefined;
      if (joinLink !== undefined && linkParent.has(joinLink)) return joinLink;
      const siteLink: string | undefined = exportedSites.get(name);
      if (siteLink !== undefined) return siteLink;
      const useLink: string | undefined = linkOfUse.get(name);
      if (useLink !== undefined) return useLink;
      if (name === activeBase || name === "root") return activeBase;
      return undefined;
    };

    // A coordinate that narrows a ball is read wherever the ball is.
    for (const { name, join } of activeJoinEntries) {
      if (join.type !== "ball") continue;
      const ballId: number = localJoinCoords.get(name)!;
      for (const { rangeBy } of [join.x, join.y, join.twist]) {
        const byId: number | undefined =
          rangeBy === undefined ? undefined : resolveLocalCoordinate(rangeBy.coordinate.of);
        if (byId !== undefined && byId !== ballId) coordNodes[ballId]!.consumerDeps.push(byId);
      }
    }

    // Process rig coordinates (`rangeBy` limits) and couplings (laws, latches, loops).
    for (const { value: rig } of rigs) {
      for (const coord of rig.coordinates ?? []) {
        if (coord.rangeBy === undefined) continue;
        const targetId: number | undefined = resolveLocalCoordinate(coord.coordinate.of);
        const byId: number | undefined = resolveLocalCoordinate(coord.rangeBy.coordinate.of);
        if (targetId !== undefined && byId !== undefined)
          coordNodes[targetId]!.consumerDeps.push(byId);
      }

      for (const coupling of rig.couplings ?? []) {
        recordCouplingEdges(
          coupling,
          resolveLocalCoordinate,
          resolveLoopEndLink,
          linkParent,
          linkJoint,
          coordNodes,
        );
      }
    }

    return { controls: exportedControls, sites: exportedSites };
  }
}

const EMPTY_MAP: ReadonlyMap<string, number> = new Map();
const EMPTY_STRING_MAP: ReadonlyMap<string, string> = new Map();
const EMPTY_EXPORTS: IPartExports = { controls: EMPTY_MAP, sites: EMPTY_STRING_MAP };
const EMPTY_JOINS: Readonly<Record<string, JoinSpec>> = {};

function mergeChoices(
  useChoices: Readonly<Record<string, string>> | undefined,
  copyChoices: Readonly<Record<string, string>> | undefined,
  givenChoices: Readonly<Record<string, string>> | undefined,
): Readonly<Record<string, string>> {
  if (
    useChoices === undefined &&
    copyChoices === undefined &&
    givenChoices === undefined
  )
    return {};
  return {
    ...(useChoices ?? {}),
    ...(copyChoices ?? {}),
    ...(givenChoices ?? {}),
  };
}

function serializeChoiceKey(
  choices: Readonly<Record<string, string>> | undefined,
): string {
  if (choices === undefined) return "";
  const keys: string[] = Object.keys(choices).sort(compareCodeUnits);
  if (keys.length === 0) return "";
  return JSON.stringify(keys.map((k) => [k, choices[k]]));
}

/**
 * Whether a drawn option can depend on the seed or the sizes of an occurrence. A single
 * option and a stated one are taken as they are, and only their own axes follow.
 */
function hasOpenAxis(
  choices: Readonly<Record<string, IAutoMovieModelChoice<string, string>>>,
): boolean {
  for (const { value, options } of Object.values(choices)) {
    const names: readonly string[] = Object.keys(options);
    if (names.length === 0) continue;
    const stated: boolean = value !== undefined && Object.hasOwn(options, value);
    if (!stated && names.length > 1) return true;
    const below = options[stated ? value! : names[0]!]!.choices;
    if (below !== undefined && hasOpenAxis(below)) return true;
  }
  return false;
}

function hasLocalDrawDeclaration(
  draw: IAutoMovieModelDraw,
  dim: string,
  optionDeclaredPath: ReadonlyMap<string, Path>,
): boolean {
  return (
    (draw.fixed !== undefined && draw.fixed[dim] !== undefined) ||
    Object.hasOwn(draw.wearer ?? {}, dim) ||
    (draw.bands !== undefined && draw.bands[dim] !== undefined) ||
    (draw.laws !== undefined && draw.laws[dim] !== undefined) ||
    (draw.limits !== undefined && draw.limits[dim] !== undefined) ||
    optionDeclaredPath.has(dim)
  );
}

function activeDrawDimensionPath(
  draw: IAutoMovieModelDraw,
  dim: string,
  at: Path,
  optionDeclaredPath: ReadonlyMap<string, Path>,
  bindings: IAutoMoviePartUse["bindings"],
  statedPlaces: ReadonlyMap<string, Path>,
  givenValues: Readonly<Record<string, number>> | undefined,
): Path | undefined {
  if (draw.fixed !== undefined && draw.fixed[dim] !== undefined)
    return [...at, "draw", "fixed", dim];
  if (Object.hasOwn(draw.wearer ?? {}, dim))
    return [...at, "draw", "wearer", dim];
  if (draw.bands !== undefined && draw.bands[dim] !== undefined)
    return [...at, "draw", "bands", dim];
  if (draw.laws !== undefined && draw.laws[dim] !== undefined)
    return [...at, "draw", "laws", dim];
  if (draw.limits !== undefined && draw.limits[dim] !== undefined)
    return [...at, "draw", "limits", dim];
  const optPath: Path | undefined = optionDeclaredPath.get(dim);
  if (optPath !== undefined) return optPath;
  if (bindings !== undefined && Object.hasOwn(bindings, dim))
    return [...at, "bindings", dim];
  const statedPath: Path | undefined = statedPlaces.get(dim);
  if (statedPath !== undefined) return statedPath;
  if (givenValues !== undefined && givenValues[dim] !== undefined)
    return [...at, "draw", "units", dim];
  return undefined;
}

function collectExpressionDims(
  node: unknown,
  onDim: (name: string) => void,
  visited?: Set<object>,
): void {
  if (node === null || typeof node !== "object") return;
  if (ArrayBuffer.isView(node)) return;
  if (Array.isArray(node)) {
    for (let i: number = 0; i < node.length; ++i)
      collectExpressionDims(node[i], onDim, visited);
    return;
  }
  const record: Readonly<Record<string, unknown>> = node as Readonly<
    Record<string, unknown>
  >;
  if (typeof record.dimension === "string") {
    if (record.model === undefined) onDim(record.dimension);
    return;
  }
  // A shared expression has the same dependencies within one lexical
  // read. Never merge reads from different uses, bindings or draw laws.
  if (typeof record.operator === "string" || typeof record.function === "string") {
    visited ??= new Set<object>();
    if (visited.has(node)) return;
    visited.add(node);
  }
  if (record.function === "ordered") {
    // Rank selection reads every key and value, even for an end rank.
    collectExpressionDims(record.by, onDim, visited);
    collectExpressionDims(record.values, onDim, visited);
    collectExpressionDims(record.index, onDim, visited);
    return;
  }
  if (
    typeof record.operator === "string" &&
    "left" in record &&
    "right" in record
  ) {
    collectExpressionDims(record.left, onDim, visited);
    collectExpressionDims(record.right, onDim, visited);
    return;
  }
  if (typeof record.function === "string" && "of" in record) {
    collectExpressionDims(record.of, onDim, visited);
    return;
  }
  if (
    (record.type === "reference" && typeof record.target === "string") ||
    (record.type === "mesh" &&
      record.mesh !== undefined &&
      typeof record.mesh === "object")
  )
    return;
  for (const [key, value] of Object.entries(record)) {
    if (key === "location" || key === "when") continue;
    collectExpressionDims(value, onDim, visited);
  }
}

function collectDrawLawDims(
  law: DrawLaw,
  onDim: (name: string) => void,
): void {
  if (law === undefined) return;
  if ("source" in law) {
    for (const entry of law.inputs) onDim(entry.dimension);
    collectExpressionDims(law.value, onDim);
    return;
  }
  if ("type" in law) {
    if (law.type === "distance") {
      for (const offset of law.offsets) onDim(offset);
      return;
    }
    switch (law.type) {
      case "projection":
        onDim(law.length);
        onDim(law.angle);
        return;
      case "incline":
        onDim(law.projection);
        onDim(law.angle);
        return;
      case "inclination":
        onDim(law.rise);
        onDim(law.run);
        return;
      case "run":
        onDim(law.rise);
        onDim(law.angle);
        return;
      case "offset":
        onDim(law.distance);
        onDim(law.perpendicular);
        return;
      case "solve":
        collectExpressionDims(law.measure, onDim);
        collectExpressionDims(law.value, onDim);
        if (law.minimum !== undefined) collectExpressionDims(law.minimum, onDim);
        if (law.maximum !== undefined) collectExpressionDims(law.maximum, onDim);
        return;
    }
  }
  collectExpressionDims(law, onDim);
}

function buildLocalLinkTree(
  baseUse: string,
  joins: readonly { readonly name: string; readonly join: JoinSpec; readonly path: Path }[],
  localJoinCoords: ReadonlyMap<string, number>,
): {
  readonly linkOfUse: ReadonlyMap<string, string>;
  readonly linkParent: ReadonlyMap<string, string | null>;
  readonly linkJoint: ReadonlyMap<string, number>;
} {
  const adj: Map<
    string,
    { readonly to: string; readonly joinName: string; readonly fixed: boolean }[]
  > = new Map();
  const addEdge = (
    from: string,
    to: string,
    joinName: string,
    fixed: boolean,
  ): void => {
    let list = adj.get(from);
    if (list === undefined) adj.set(from, (list = []));
    list.push({ to, joinName, fixed });
  };
  for (const { name, join } of joins) {
    const fromKey: string =
      join.from.key !== undefined ? `${join.from.use}[${join.from.key}]` : join.from.use;
    const toKey: string =
      join.to.key !== undefined ? `${join.to.use}[${join.to.key}]` : join.to.use;
    const fixed: boolean = join.type === "fixed";
    addEdge(fromKey, toKey, name, fixed);
    addEdge(toKey, fromKey, name, fixed);
  }

  const linkOfUse: Map<string, string> = new Map([[baseUse, baseUse]]);
  const linkParent: Map<string, string | null> = new Map([[baseUse, null]]);
  const linkJoint: Map<string, number> = new Map();
  const queue: string[] = [baseUse];
  let head: number = 0;
  while (head < queue.length) {
    const cur: string = queue[head++]!;
    const curLink: string = linkOfUse.get(cur)!;
    for (const edge of adj.get(cur) ?? []) {
      if (linkOfUse.has(edge.to)) continue;
      if (edge.fixed) {
        linkOfUse.set(edge.to, curLink);
      } else {
        linkOfUse.set(edge.to, edge.joinName);
        linkParent.set(edge.joinName, curLink);
        const jointCoord: number | undefined = localJoinCoords.get(edge.joinName);
        if (jointCoord !== undefined) linkJoint.set(edge.joinName, jointCoord);
      }
      queue.push(edge.to);
    }
  }
  return { linkOfUse, linkParent, linkJoint };
}

function recordCouplingEdges(
  coupling: IAutoMovieModelCoupling,
  resolveCoord: (name: string) => number | undefined,
  resolveEndLink: (name: string) => string | undefined,
  linkParent: ReadonlyMap<string, string | null>,
  linkJoint: ReadonlyMap<string, number>,
  coordNodes: ICoordNode[],
): void {
  const linkWhile = (
    targetId: number | undefined,
    conditions: readonly { readonly coordinate: { readonly of: string } }[] | undefined,
  ): void => {
    if (targetId === undefined || conditions === undefined) return;
    const target: ICoordNode = coordNodes[targetId]!;
    for (const cond of conditions) {
      const condId: number | undefined = resolveCoord(cond.coordinate.of);
      if (condId !== undefined && condId !== targetId)
        target.consumerDeps.push(condId);
    }
  };

  switch (coupling.type) {
    case "latch": {
      const lockedId: number | undefined = resolveCoord(coupling.locked.of);
      const byId: number | undefined = resolveCoord(coupling.by.of);
      if (lockedId !== undefined && byId !== undefined)
        coordNodes[lockedId]!.consumerDeps.push(byId);
      return;
    }
    case "loop": {
      const linkA: string | undefined = resolveEndLink(coupling.a);
      const linkB: string | undefined = resolveEndLink(coupling.b);
      if (linkA === undefined || linkB === undefined) return;
      const chainA: readonly string[] = ancestorsOf(linkA, linkParent);
      const chainB: readonly string[] = ancestorsOf(linkB, linkParent);
      const setA: ReadonlySet<string> = new Set(chainA);
      const setB: ReadonlySet<string> = new Set(chainB);
      for (const link of chainA) {
        if (setB.has(link)) continue;
        const jId: number | undefined = linkJoint.get(link);
        if (jId !== undefined) coordNodes[jId]!.reached = true;
      }
      for (const link of chainB) {
        if (setA.has(link)) continue;
        const jId: number | undefined = linkJoint.get(link);
        if (jId !== undefined) coordNodes[jId]!.reached = true;
      }
      return;
    }
    case "sum": {
      const termIds: (number | undefined)[] = coupling.terms.map((t) =>
        resolveCoord(t.coordinate.of),
      );
      const exact: boolean =
        typeof coupling.range.least === "number" &&
        typeof coupling.range.most === "number" &&
        coupling.range.least === coupling.range.most;
      if (coupling.terms.length === 1) {
        const onlyId: number | undefined = termIds[0];
        if (onlyId !== undefined) {
          const timesName: string | undefined = coupling.terms[0]!.times?.of;
          if (timesName !== undefined) {
            const timesId: number | undefined = resolveCoord(timesName);
            if (timesId !== undefined)
              coordNodes[onlyId]!.consumerDeps.push(timesId);
          }
          linkWhile(onlyId, coupling.while);
          coordNodes[onlyId]!.reached = true;
        }
        return;
      }
      if (exact) {
        const followerId: number | undefined = termIds[0];
        if (followerId !== undefined) {
          const followerNode: ICoordNode = coordNodes[followerId]!;
          followerNode.reached = true;
          for (let i: number = 1; i < termIds.length; ++i) {
            const leaderId: number | undefined = termIds[i];
            if (leaderId !== undefined && leaderId !== followerId)
              followerNode.consumerDeps.push(leaderId);
          }
          for (const term of coupling.terms) {
            if (term.times === undefined) continue;
            const timesId: number | undefined = resolveCoord(term.times.of);
            if (timesId !== undefined && timesId !== followerId)
              followerNode.consumerDeps.push(timesId);
          }
          linkWhile(followerId, coupling.while);
        }
      } else {
        // Bounded shared-range constraint: all participating terms constrain one another.
        const present: number[] = [];
        for (const id of termIds)
          if (id !== undefined) present.push(id);
        for (const id of present) {
          const node: ICoordNode = coordNodes[id]!;
          node.reached = true;
          for (const other of present)
            if (other !== id) node.consumerDeps.push(other);
          for (const term of coupling.terms) {
            if (term.times === undefined) continue;
            const timesId: number | undefined = resolveCoord(term.times.of);
            if (timesId !== undefined && timesId !== id)
              node.consumerDeps.push(timesId);
          }
          linkWhile(id, coupling.while);
        }
      }
      return;
    }
    case "swing": {
      const followerId: number | undefined = resolveCoord(coupling.follower.of);
      const ballId: number | undefined = resolveCoord(coupling.ball);
      if (followerId !== undefined) {
        coordNodes[followerId]!.reached = true;
        if (ballId !== undefined && ballId !== followerId)
          coordNodes[followerId]!.consumerDeps.push(ballId);
        linkWhile(followerId, coupling.while);
      }
      return;
    }
    case "table":
    case "rod": {
      const followerId: number | undefined = resolveCoord(coupling.follower.of);
      const leaderId: number | undefined = resolveCoord(coupling.leader.of);
      if (followerId !== undefined) {
        coordNodes[followerId]!.reached = true;
        if (leaderId !== undefined && leaderId !== followerId)
          coordNodes[followerId]!.consumerDeps.push(leaderId);
        linkWhile(followerId, coupling.while);
      }
      return;
    }
    case "formula":
    case "linkage":
    case "passing":
    case "pickup":
    case "stroke":
    case "line": {
      const followerId: number | undefined = resolveCoord(coupling.follower.of);
      const leaderId: number | undefined = resolveCoord(coupling.leader.of);
      if (followerId !== undefined) {
        coordNodes[followerId]!.reached = true;
        if (leaderId !== undefined && leaderId !== followerId)
          coordNodes[followerId]!.consumerDeps.push(leaderId);
      }
      return;
    }
  }
}

function ancestorsOf(
  link: string,
  linkParent: ReadonlyMap<string, string | null>,
): readonly string[] {
  const out: string[] = [];
  for (
    let cur: string | null | undefined = link;
    cur !== null && cur !== undefined;
    cur = linkParent.get(cur)
  )
    out.push(cur);
  return out;
}

function propagateSizeDemand(nodes: readonly ISizeNode[]): void {
  const queue: number[] = [];
  for (let i: number = 0; i < nodes.length; ++i)
    if (nodes[i]!.consumed) queue.push(i);
  let head: number = 0;
  while (head < queue.length) {
    const cur: ISizeNode = nodes[queue[head++]!]!;
    for (let i: number = 0; i < cur.deps.length; ++i) {
      const depId: number = cur.deps[i]!;
      const dep: ISizeNode = nodes[depId]!;
      if (!dep.consumed) {
        dep.consumed = true;
        queue.push(depId);
      }
    }
  }
}

function propagateCoordConsumers(nodes: readonly ICoordNode[]): void {
  const queue: number[] = [];
  for (let i: number = 0; i < nodes.length; ++i)
    if (nodes[i]!.hasConsumer) queue.push(i);
  let head: number = 0;
  while (head < queue.length) {
    const cur: ICoordNode = nodes[queue[head++]!]!;
    for (let i: number = 0; i < cur.consumerDeps.length; ++i) {
      const depId: number = cur.consumerDeps[i]!;
      const dep: ICoordNode = nodes[depId]!;
      if (!dep.hasConsumer) {
        dep.hasConsumer = true;
        queue.push(depId);
      }
    }
  }
}

function propagateCoordReach(nodes: readonly ICoordNode[]): void {
  const queue: number[] = [];
  for (let i: number = 0; i < nodes.length; ++i)
    if (nodes[i]!.reached) queue.push(i);
  let head: number = 0;
  while (head < queue.length) {
    const cur: ICoordNode = nodes[queue[head++]!]!;
    for (let i: number = 0; i < cur.reachTargets.length; ++i) {
      const nextId: number = cur.reachTargets[i]!;
      const next: ICoordNode = nodes[nextId]!;
      if (!next.reached) {
        next.reached = true;
        queue.push(nextId);
      }
    }
  }
}

function unreadWarning(
  segments: Path,
  value: string,
  reason: string,
  fix: string,
): Finding {
  return {
    ...familyFinding("model.unread", "reference", segments, value, reason, fix),
    severity: "warning",
  };
}
