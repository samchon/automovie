import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentSight,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { deriveSeed } from "../counter-random/deriveSeed";
import { familyFinding } from "../family/familyFinding";
import { ENVIRONMENT_MODEL } from "../model-runtime/ENVIRONMENT_MODEL";
import { LENT_PRODUCT } from "../model-runtime/LENT_PRODUCT";
import { MODEL_STRUCTURE } from "../model-runtime/MODEL_STRUCTURE";
import { detachModelData } from "../model-runtime/detachModelData";
import { statedLaws } from "../model-runtime/statedLaws";
import type { IPathTree } from "../path-tree/IPathTree";
import { ownerPath } from "../path-tree/ownerPath";
import { expandPartSpaceRepeat } from "../part-model/expandPartSpaceRepeat";
import { pathNode } from "../path-tree/pathNode";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import { environmentFinding } from "./environmentFinding";
import { environmentPose } from "./environmentPose";
import { placedModelPath } from "./placedModelPath";
import { prepareModelAddress } from "./prepareModelAddress";
import { prepareRepeatSelection } from "./prepareRepeatSelection";
import { publishPartModel } from "./publishPartModel";
import { readEnvironmentSource } from "./readEnvironmentSource";
import { readEnvironmentSpace } from "./readEnvironmentSpace";
import { resolveModelControl } from "./resolveModelControl";

/**
 * Read an environment with every model that it places. A model that comes with findings
 * is placed, and they are handed on, each once.
 */
export function environmentInput(
  request: IAutoMovieCompilerRequest,
  selection: IAutoMovieCompilerSelection<"environment">,
  read: (
    context: IAutoMovieCompilerQueryContext,
    key: { readonly input: IAutoMovieCompilerSelection<"environment"> },
  ) => ReturnType<typeof readEnvironmentSource> = readEnvironmentSource,
  resolveSpace?: readEnvironmentSpace.Resolve,
  resolvePartUse?: environmentInput.ResolvePartUse,
  kinds?: ReadonlyMap<string, IEnvironmentKind<unknown>>,
  site: IAutoMovieCompilerRequest.ISite = { selection },
): IAutoMovieResult<IEnvironmentInput, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IEnvironmentInput | null> {
  type Reference = IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentModelSource>;
  type Binding = IAutoMovieCompilerModel & {
    [ENVIRONMENT_MODEL]: (
      selection: IAutoMovieCompilerModel.ISource,
      seed?: number,
    ) => ReturnType<IAutoMovieCompilerModel["compile"]>;
    [LENT_PRODUCT]: IAutoMovieCompilerModel["product"];
    [MODEL_STRUCTURE]?: (
      publication: IAutoMovieModelPublication,
    ) => (() => string) | undefined;
  };
  const scope: readonly IAutoMovieCompilerOwner[] = selection.scope ?? [];
  const root = request.run(site, (context) => read(context, { input: selection }));
  if (root.value === null)
    return {
      success: false,
      value: null,
      errors: root.success ? [] : root.errors,
      ...(root.warnings && { warnings: root.warnings }),
    };
  const { source, placed, key } = root.value;
  // One node stands for each entry's use of one model.
  type Use = IPathTree<string, IEnvironmentInput.IModel>;
  type Shared = IPathTree<string, {
    readonly model: IEnvironmentInput.IModel;
    readonly warnings: readonly IAutoMovieCompilerFinding[];
  }>;
  const models: Use = { next: new Map() };
  // Draws are occurrence-specific. Unseeded entries may share a resolved
  // model, but each opening and actuator still owns its pose below.
  const shared: Shared | undefined = source.seed === undefined && source.entries.length > 1
    ? { next: new Map() }
    : undefined;
  // An unqualified name still checks the entry before a shared parent.
  // This tree lives no longer than the request that recorded those reads.
  const resolve = prepareModelAddress();
  const unavailable: string[] = [];
  const requested = new Set<Use>();
  const errors: IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">[] = root.success
    ? []
    : [...root.errors];
  const warnings: readEnvironmentSpace.Finding[] = [...(root.warnings ?? [])];
  function hasFinding(
    list: readonly IAutoMovieCompilerFinding[],
    candidate: IAutoMovieCompilerFinding,
  ): boolean {
    for (let i: number = 0; i < list.length; ++i)
      if (sameFinding(list[i]!, candidate)) return true;
    return false;
  }
  for (const entry of placed) {
    let missing: boolean = false;
    // Many copy stations can refer to the same inline definition. Encode
    // that definition once while still recording every station's location.
    const nodes = entry.uses.length > 1 ? new Map<Reference, Use>() : undefined;
    const use = (ref: Reference): Use => {
      const known = nodes?.get(ref);
      if (known) return known;
      const node = pathNode(models, placedModelPath(entry.id, ref));
      nodes?.set(ref, node);
      return node;
    };
    const refs: Reference[] = [];
    // Resolve each model once, with every place of the entry that states how it stands.
    const drawn = new Map<Use, IEnvironmentKind.IStand[]>();
    const note = (ref: Reference, row: IEnvironmentKind.IStand): void => {
      const node = use(ref);
      const rows = drawn.get(node);
      if (rows) rows.push(row);
      else {
        refs.push(ref);
        drawn.set(node, [row]);
      }
    };
    for (const { model, stands } of entry.uses)
      if (stands)
        note(model, entry.rootOpening ? stands : { ...stands, path: ["entries", entry.id, "content", ...stands.path] });
      else refs.push(model);
    const owners = [
      ...scope,
      { type: "environment", id: source.id },
      ...(entry.rootOpening ? [] : [{ type: entry.type, id: entry.id }]),
    ];
    for (const ref of refs) {
      const node: Use = use(ref);
      if (requested.has(node)) continue;
      requested.add(node);
      const model = request.model;
      if (!bound(model)) throw new Error("Missing installed model service");
      function dependency(
        finding: IAutoMovieCompilerFinding,
        path?: IEnvironmentKind.Path,
        asWarning: boolean = false,
      ): void {
        const targetList = asWarning ? warnings : errors;
        const severity = asWarning ? ("warning" as const) : finding.severity;
        if (!path) {
          targetList.push({
            ...finding,
            kind: "dependency",
            ...(severity !== undefined && { severity }),
            causes: [finding],
          });
          return;
        }
        const located = request.run<never, "dependency">(site, () => ({
          success: false,
          value: null,
          errors: [
            familyFinding(
              finding.producer,
              "dependency",
              [...path, ...finding.segments],
              null,
              finding.reason,
              finding.fix,
              finding.expected,
            ),
          ],
        }));
        if (!located.success) for (const at of located.errors) {
          if (at.kind === "dependency") {
            targetList.push({
              ...finding,
              kind: "dependency",
              ...(severity !== undefined && { severity }),
              path: at.path,
              segments: at.segments,
              sources: at.sources,
              iterations: [...at.iterations, ...finding.iterations],
              causes: [finding],
            });
          } else if (!hasFinding(targetList, at)) {
            targetList.push(at);
          }
        }
      }
      // Every product of a model repeats what is wrong with the model.
      const told: IAutoMovieCompilerFinding[] = [];
      const toldWarnings: IAutoMovieCompilerFinding[] = [];
      const collectedWarnings: IAutoMovieCompilerFinding[] = [];
      const fallbackPath: IEnvironmentKind.Path = ["entries", entry.id, "content", "model"];
      const modelPath = (row: IEnvironmentKind.IStand): IEnvironmentKind.Path =>
        row.direct ? row.path : [...row.path, "model"];
      const modelPaths = (): readonly IEnvironmentKind.Path[] =>
        drawn.get(node)?.map(modelPath) ?? [fallbackPath];
      function hand(
        found: readonly IAutoMovieCompilerFinding[],
        targetRows?: readonly IEnvironmentKind.IStand[],
      ): void {
        const rows = targetRows ?? drawn.get(node);
        const fresh: IAutoMovieCompilerFinding[] = [];
        for (const e of found) {
          if (hasFinding(told, e)) continue;
          // An inline model can repeat the enclosing declaration's admission.
          // A referenced model's rejected edit, however, was first reported
          // by address lookup. Its publication depends on that same edit at
          // the original compiler path, once across all the model's products.
          if (e.producer === "compiler" && !root.success && hasFinding(root.errors, e)) continue;
          told.push(e);
          if (e.producer === "compiler" && hasFinding(errors, e)) dependency(e);
          else fresh.push(e);
        }
        if (!fresh.length) return;
        if (rows) {
          for (const row of rows)
            for (const e of fresh) dependency(e, modelPath(row));
        } else {
          for (const e of fresh) dependency(e, fallbackPath);
        }
      }
      function collectBaseWarnings(
        found: readonly IAutoMovieCompilerFinding[] | undefined,
      ): void {
        if (!found?.length) return;
        for (const w of found) {
          if (hasFinding(toldWarnings, w)) continue;
          toldWarnings.push(w);
          collectedWarnings.push(w);
        }
      }
      function emitWarningsFor(
        found: readonly IAutoMovieCompilerFinding[] | undefined,
        targetRows: readonly IEnvironmentKind.IStand[] | undefined,
      ): void {
        if (!found?.length) return;
        if (targetRows) {
          for (const row of targetRows)
            for (const w of found) dependency(w, modelPath(row), true);
        } else {
          for (const w of found) dependency(w, fallbackPath, true);
        }
      }

      if (ref === null || typeof ref !== "object" ||
          ("part" in ref && (ref.part === null || typeof ref.part !== "object"))) {
        const invalid = request.run<never, "reference">(site, () => ({
          success: false,
          value: null,
          errors: modelPaths().map((segments) => familyFinding(
            "environment.model", "reference", segments, null, "Missing placed model.",
            ref ? "Select a part-model in lexical scope." : "Supply a model or a reference in lexical scope.",
          )),
        }));
        if (!invalid.success)
          for (const e of invalid.errors)
            if (!hasFinding(errors, e)) errors.push(e);
        missing = true;
        continue;
      }
      let base: IEnvironmentInput.IModel | undefined;
      const isPartUse = "part" in ref;
      if (isPartUse) {
        const partUse = detachModelData<IAutoMoviePartUse>(ref);
        let partScope: readonly IAutoMovieCompilerOwner[] = owners;
        if (partUse.part.type === "reference") {
          const refPart = partUse.part;
          const address = request.run<readonly IAutoMovieCompilerOwner[], "reference">(
            site,
            (context) => {
              const chain = refPart.scope ?? owners;
              const path = resolve(
                "part-model",
                refPart.id,
                chain,
                !!refPart.scope,
                (s) => Boolean(context.member("part-model", refPart.id, s)),
              );
              if (path) return { success: true, value: path };
              return {
                success: false,
                value: null,
                errors: modelPaths().map((segments) =>
                  familyFinding(
                    "environment.model",
                    "reference",
                    segments,
                    refPart.id,
                    "Missing placed model.",
                    "Select a part-model in lexical scope.",
                  ),
                ),
              };
            },
          );
          if (!address.success) {
            for (const e of address.errors)
              if (!hasFinding(errors, e)) errors.push(e);
          }
          if (address.value === null) {
            missing = true;
            continue;
          }
          partScope = address.value;
        }
        if (!resolvePartUse) {
          const unsupported = request.run<never, "unsupported">(site, () => ({
            success: false,
            value: null,
            errors: [
              familyFinding(
                "environment.model",
                "unsupported",
                ["entries", entry.id, "content"],
                entry.id,
                "No part-model use resolver is installed.",
                "Install part-model queries in this session.",
              ),
            ],
          }));
          if (!unsupported.success)
            for (const e of unsupported.errors)
              if (!hasFinding(errors, e)) errors.push(e);
          missing = true;
          continue;
        }
        const seed: number | undefined = source.seed === undefined
          ? undefined
          : Number.parseInt(
              deriveSeed(String(source.seed), source.id, entry.id, entry.id).slice(0, 13),
              16,
            );
        const compiled = request.run({ selection }, (context) =>
          resolvePartUse(context, {
            id: entry.id,
            use: partUse,
            scope: partScope,
            ...(seed !== undefined && { seed }),
          }),
        );
        if (!compiled.success) hand(compiled.errors);
        collectBaseWarnings(compiled.warnings);
        emitWarningsFor(collectedWarnings, drawn.get(node));
        if (compiled.value === null) {
          missing = true;
          continue;
        }
        base = publishPartModel(model, compiled.value);
      } else {
        const target = ref.type === "reference" ? ref.target : ref.type;
        const address = request.run<readonly IAutoMovieCompilerOwner[], "reference">(
          site,
          (context) => {
            const chain = ref.type === "reference" && ref.scope
              ? ref.scope
              : owners;
            const path = resolve(
              target,
              ref.id,
              chain,
              ref.type !== "reference" || !!ref.scope,
              (scope) => Boolean(context.member(target, ref.id, scope)),
            );
            if (path) return { success: true, value: path };
            return {
              success: false,
              value: null,
              errors: modelPaths().map((segments) =>
                familyFinding(
                  "environment.model",
                  "reference",
                  segments,
                  ref.id,
                  "Missing placed model.",
                  "Select a model in lexical scope.",
                ),
              ),
            };
          },
        );
        if (!address.success) {
          for (const e of address.errors)
            if (!hasFinding(errors, e)) errors.push(e);
        }
        if (address.value === null) {
          missing = true;
          continue;
        }
        const seed: number | undefined = source.seed === undefined
          ? undefined
          : Number.parseInt(
              deriveSeed(String(source.seed), source.id, entry.id, ref.id).slice(
                0,
                13,
              ),
              16,
            );
        // What stands still reads no joints, so it keeps its own copy.
        const common = shared && pathNode(shared,
          [entry.still ? "still" : "jointed", target, ref.id, ...ownerPath(address.value)]);
        base = common?.value?.model;
        if (common?.value) collectBaseWarnings(common.value.warnings);
        if (!base) {
          const publication = model[ENVIRONMENT_MODEL](
            { target, id: ref.id, scope: address.value },
            seed,
          );
          if (!publication.success) hand(publication.errors);
          collectBaseWarnings(publication.warnings);
          if (publication.value === null) {
            emitWarningsFor(collectedWarnings, drawn.get(node));
            missing = true;
            continue;
          }
          // The layout only reads them, and what it answers is copied where it is kept.
          const scene = model[LENT_PRODUCT](publication.value, { type: "scene" });
          const fixed = model[LENT_PRODUCT](publication.value, {
            type: "fixedParts",
          });
          const joints = entry.still
            ? { success: true as const, value: [] }
            : model[LENT_PRODUCT](publication.value, { type: "joints" });
          const rig = entry.still
            ? { success: true as const, value: null }
            : model[LENT_PRODUCT](publication.value, { type: "statedRig" });
          const solids = model[LENT_PRODUCT](publication.value, {
            type: "solids",
          });
          for (const result of [scene, fixed, joints, rig, solids]) {
            if (!result.success) hand(result.errors);
            if ("warnings" in result) collectBaseWarnings(result.warnings);
          }
          if (
            scene.value === null ||
            fixed.value === null ||
            joints.value === null ||
            solids.value === null
          ) {
            emitWarningsFor(collectedWarnings, drawn.get(node));
            missing = true;
            continue;
          }
          const structure = model[MODEL_STRUCTURE]?.(publication.value);
          base = { publication: publication.value, ...(structure && { structure }),
            scene: scene.value, fixed: fixed.value,
            joints: joints.value, laws: statedLaws(joints.value, rig.value), solids: solids.value };
          // Snapshot immutable base warnings before pose preparation so driven
          // uses never leak preparation warnings into later shared entries.
          if (common && !told.length)
            common.value = { model: base, warnings: Object.freeze([...collectedWarnings]) };
        }
        // Emit all collected base warnings grouped per occurrence row so cold and warm runs match identically.
        emitWarningsFor(collectedWarnings, drawn.get(node));
      }
      if (!base) {
        missing = true;
        continue;
      }
      const poses = new Map<string, IEnvironmentInput.IModel>();
      const drives = new Map<string, Record<string, readonly number[]>>();
      const drivePaths = new Map<string, IEnvironmentKind.Path>();
      const drivenRows: IEnvironmentKind.IStand[] = [];
      const { joints } = base;
      // Only lent products guarantee stable joint records. Preserve the read
      // order for joints supplied by a part-use resolver.
      let jointSet: ReadonlySet<string> | undefined = isPartUse
        ? new Set(joints.map((joint) => joint.id))
        : undefined;
      for (const row of drawn.get(node) ?? []) {
        const { name, path, values, open } = row;
        if (!values && !open?.length) continue;
        drivenRows.push(row);
        drivePaths.set(name, [...path, "values"]);
        const resolvedDrives = new Map<
          string,
          { readonly authoredName: string; readonly asked: number }
        >();
        if (open?.length) {
          for (const openName of open) {
            jointSet ??= new Set(joints.map((joint) => joint.id));
            const target: string | undefined = resolveModelControl(base, openName, jointSet);
            if (target === undefined || resolvedDrives.has(target)) continue;
            const joint = joints.find((j) => j.id === target);
            const range = joint?.axes[0]?.range;
            // What opens stands at the farther end of its travel where nothing else is stated.
            if (range) {
              resolvedDrives.set(target, {
                authoredName: openName,
                asked: Math.abs(range[0]) > Math.abs(range[1]) ? range[0] : range[1],
              });
            }
          }
        }
        if (values) {
          for (const [valueName, askedVal] of Object.entries(values)) {
            jointSet ??= new Set(joints.map((joint) => joint.id));
            const target: string | undefined = resolveModelControl(base, valueName, jointSet);
            if (target === undefined) continue;
            // Explicit `values` takes priority over `open` for the same resolved joint.
            resolvedDrives.set(target, { authoredName: valueName, asked: askedVal });
          }
        }
        // A value past a stop holds at the stop. One of no joint is told where the opening is filled.
        drives.set(
            name,
            Object.fromEntries(
              joints.flatMap((joint): [string, readonly number[]][] => {
                const entry = resolvedDrives.get(joint.id);
                if (entry === undefined) return [];
                const { authoredName, asked } = entry;
                const range = joint.axes[0]?.range;
                const [least, most] = range ?? [-Infinity, Infinity];
                const value: number = Math.min(most, Math.max(least, asked));
                if (value !== asked) {
                  const outside = request.run<never, AutoMovieEnvironmentFindingKind>(
                    site,
                    () => ({
                      success: false,
                      value: null,
                      errors: [
                        environmentFinding(
                          "environment.opening",
                          new EnvironmentFault(
                            [...path, "values", authoredName],
                            `Panel ${authoredName} outside its travel`,
                            {
                              kind: "range",
                              minimum: least,
                              maximum: most,
                              unit: joint.axes[0]!.unit,
                            },
                            undefined,
                            asked,
                          ),
                        ),
                      ],
                    }),
                  );
                  if (!outside.success)
                    for (const e of outside.errors)
                      if (!hasFinding(errors, e)) errors.push(e);
                }
                return [[joint.id, [value]]];
              }),
            ),
          );
      }
      if (drives.size) {
        const reader = model.prepare(base.publication, {
          tables: ["pose"],
          poseAffordances: "scene",
          sites: [],
        });
        if (!reader.success) hand(reader.errors, drivenRows);
        const freshPrep: IAutoMovieCompilerFinding[] = [];
        for (const w of reader.warnings ?? []) {
          if (hasFinding(toldWarnings, w)) continue;
          toldWarnings.push(w);
          freshPrep.push(w);
        }
        emitWarningsFor(freshPrep, drivenRows);
        if (reader.value !== null) for (const [name, state] of drives) {
          const result = reader.value.read({ type: "pose", state });
          if (!result.success)
            for (const e of result.errors) dependency(e, drivePaths.get(name));
          if (result.warnings)
            for (const w of result.warnings) dependency(w, drivePaths.get(name), true);
          if (result.value !== null)
            poses.set(name, environmentPose(base, result.value));
        }
      }
      node.value = poses.size ? { ...base, poses } : base;
    }
    if (missing) unavailable.push(entry.id);
  }
  const repeats = root.value.space && prepareRepeatSelection(root.value.space);
  const space = root.value.space && readEnvironmentSpace(
    request, selection, root.value.space, resolveSpace,
    (layout, use) => environmentInput(request.with(layout), { target: "environment", id: layout.id },
      read, resolveSpace, resolvePartUse, kinds, use),
    errors, warnings, source.links, repeats,
  );
  const spaceSights: readonly IEnvironmentInput.ISpaceSight[] = root.value.space && repeats
    ? collectSpaceSights(root.value.space, repeats, source.choices)
    : [];
  const value: IEnvironmentInput = {
    key,
    source,
    scope,
    models,
    ...space,
    ...(spaceSights.length ? { spaceSights } : {}),
    ...(kinds?.size ? { kinds } : {}),
    ...(unavailable.length && { unavailable }),
  };
  const heard = warnings.length ? { warnings } : {};
  return errors.length
    ? { success: false, value, errors, ...heard }
    : { success: true, value, ...heard };

  function bound(model: IAutoMovieCompilerModel): model is Binding {
    return ENVIRONMENT_MODEL in model;
  }
}

/** Walk definitions once before expanding only the occurrences that declare a sight. */
function collectSpaceSights(
  root: IAutoMoviePartSpace,
  repeats: ReturnType<typeof prepareRepeatSelection>,
  choices?: Readonly<Record<string, string>>,
): readonly IEnvironmentInput.ISpaceSight[] {
  const parents = new Map<IAutoMoviePartSpace, IAutoMoviePartSpace[]>([[root, []]]);
  const demanded = new Set<IAutoMoviePartSpace>();
  for (const space of parents.keys()) {
    if (space.sights?.length) demanded.add(space);
    for (const child of space.children ?? []) {
      include(child.space, space);
      if (child.repeat?.byKey) for (const override of Object.values(child.repeat.byKey))
        if (override?.space) include(override.space, space);
    }
  }
  for (const space of demanded)
    for (const owner of parents.get(space)!) demanded.add(owner);
  if (!demanded.size) return [];
  const active = new Set<IAutoMoviePartSpace>();
  const out: IEnvironmentInput.ISpaceSight[] = [];
  visit(root, [], ["space"], choices);
  return out;

  function include(child: IAutoMoviePartSpace, parent: IAutoMoviePartSpace): void {
    const owners = parents.get(child);
    if (owners) owners.push(parent);
    else parents.set(child, [parent]);
  }

  function visit(
    space: IAutoMoviePartSpace, prefix: readonly string[], source: readonly (string | number)[],
    inherited?: Readonly<Record<string, string>>,
  ): void {
    if (!demanded.has(space) || active.has(space)) return;
    active.add(space);
    const activeState = space.layout?.choices ?? inherited;
    for (const [i, sight] of (space.sights ?? []).entries()) {
      const demand: IAutoMovieEnvironmentSight = prefix.length ? {
        ...sight,
        from: [prefix[0]!, ...prefix.slice(1), ...sight.from],
        to: [prefix[0]!, ...prefix.slice(1), ...sight.to],
      } : sight;
      out.push({ occurrence: prefix, demand, segments: [...source, "sights", i],
        ...(activeState && { activeState }) });
    }
    for (const [i, child] of (space.children ?? []).entries()) {
      const path = [...prefix, child.name];
      const at = [...source, "children", i];
      const repeat = child.repeat;
      if (!repeat) {
        visit(child.space, path, [...at, "space"], activeState);
        continue;
      }
      const { byKey } = repeat;
      if (!demanded.has(child.space) || active.has(child.space)) {
        // A sparse override must follow station order, including numeric-looking keys.
        if (!byKey) continue;
        const selected: { key: string; space: IAutoMoviePartSpace; ordinal: number }[] = [];
        for (const [key, value] of Object.entries(byKey)) {
          if (!value?.space || !demanded.has(value.space)) continue;
          const ordinal = repeats.ordinal(repeat, path, prefix.length, key);
          if (ordinal !== undefined) selected.push({ key, space: value.space, ordinal });
        }
        selected.sort((a, b) => a.ordinal - b.ordinal);
        for (const { key, space: member } of selected)
          visit(member, [...path, key], [...at, "repeat", "byKey", key, "space"], activeState);
        continue;
      }
      const expanded = expandPartSpaceRepeat(repeats.at(repeat, path, prefix.length), [], "compact");
      const { generated } = expanded;
      const count = generated?.count ?? expanded.keys.length;
      for (let j = 0; j < count; ++j) {
        const key = generated ? generated.prefix + j : expanded.keys[j]!;
        const member = byKey && Object.hasOwn(byKey, key) ? byKey[key]?.space : undefined;
        visit(member ?? child.space, [...path, key],
          member ? [...at, "repeat", "byKey", key, "space"] : [...at, "space"], activeState);
      }
    }
    active.delete(space);
  }
}

export namespace environmentInput {
  export type ResolvePartUse = (
    context: IAutoMovieCompilerQueryContext,
    key: {
      readonly id: string;
      readonly use: IAutoMoviePartUse;
      readonly scope?: readonly IAutoMovieCompilerOwner[];
      readonly seed?: number;
    },
  ) => IAutoMovieResult<
    IAutoMovieGeometryPartCompiled,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieGeometryPartCompiled | null
  >;
}

/** Structural typed equality on all compiler-finding fields without JSON loss of `-0` or `Infinity`. */
function sameFinding(
  a: IAutoMovieCompilerFinding,
  b: IAutoMovieCompilerFinding,
): boolean {
  if (a === b) return true;
  return (
    a.producer === b.producer &&
    a.kind === b.kind &&
    a.severity === b.severity &&
    a.reason === b.reason &&
    a.fix === b.fix &&
    sameValue(a.segments, b.segments) &&
    sameValue(a.value, b.value) &&
    sameValue(a.expected, b.expected) &&
    sameValue(a.sources, b.sources) &&
    sameValue(a.iterations, b.iterations) &&
    sameValue(a.feasible, b.feasible) &&
    sameValue(a.termination, b.termination) &&
    sameValue(a.witness, b.witness) &&
    sameValue(a.verdict, b.verdict) &&
    sameValue(a.causes, b.causes)
  );
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object")
    return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    for (let i: number = 0; i < a.length; ++i)
      if (!sameValue(a[i], b[i])) return false;
    return true;
  }
  const aObj = a as Record<string, unknown>;
  const bObj = b as Record<string, unknown>;
  const aKeys: string[] = Object.keys(aObj);
  const bKeys: string[] = Object.keys(bObj);
  if (aKeys.length !== bKeys.length) return false;
  for (let i: number = 0; i < aKeys.length; ++i) {
    const key: string = aKeys[i]!;
    if (!Object.hasOwn(bObj, key) || !sameValue(aObj[key], bObj[key]))
      return false;
  }
  return true;
}
