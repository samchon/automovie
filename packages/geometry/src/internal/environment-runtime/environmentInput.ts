import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";

import { deriveSeed } from "../counter-random/deriveSeed";
import { familyFinding } from "../family/familyFinding";
import { holdsChoice } from "../family/holdsChoice";
import { ENVIRONMENT_MODEL } from "../model-runtime/ENVIRONMENT_MODEL";
import { statedLaws } from "../model-runtime/statedLaws";
import type { IPathTree } from "../path-tree/IPathTree";
import { ownerPath } from "../path-tree/ownerPath";
import { pathNode } from "../path-tree/pathNode";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import { environmentFinding } from "./environmentFinding";
import { environmentKind } from "./environmentKind";
import { environmentPose } from "./environmentPose";
import { placedModelPath } from "./placedModelPath";

/**
 * Read an environment with every model that it places. A model that comes with findings
 * is placed, and they are handed on, each once.
 */
export function environmentInput(
  request: IAutoMovieCompilerRequest,
  selection: IAutoMovieCompilerSelection<"environment">,
  structural: boolean = false,
): IAutoMovieResult<IEnvironmentInput, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IEnvironmentInput | null> {
  type Reference = IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentModelSource>;
  type Binding = IAutoMovieCompilerModel & {
    [ENVIRONMENT_MODEL]: (
      selection: IAutoMovieCompilerModel.ISource,
      seed?: number,
      structural?: boolean,
    ) => ReturnType<IAutoMovieCompilerModel["compile"]>;
  };
  const scope: readonly IAutoMovieCompilerOwner[] = selection.scope ?? [];
  const root = request.run<IEnvironmentInput["source"], "reference" | "unsupported" | "duplicate", IEnvironmentInput["source"] | null>({ selection }, (
    context,
  ) => {
    const node = context.member("environment", selection.id, scope);
    if (!node) return { success: false, value: null, errors: [familyFinding("environment.source", "reference",
      [], selection.id, "Missing environment.", "Select an environment in this scope.")] };
    const faults: ReturnType<typeof familyFinding<"reference" | "unsupported" | "duplicate">>[] = [];
    const names = new Set<string>();
    const choices: Readonly<Record<string, string>> = node.field("choices")?.value ?? {};
    const entries = node.field("entries")!.value.filter((entry, i) => {
      const stands: boolean = holdsChoice(choices, entry.when, ({ finding }) => {
        faults.push(finding("environment.source", ["entries", i]));
      });
      if (!stands) return false;
      if (!names.has(entry.id)) {
        names.add(entry.id);
        return true;
      }
      faults.push(familyFinding("environment.source", "duplicate", ["entries", i, "id"], entry.id,
        "An earlier entry has this id, so this one is left out.", "Rename one entry."));
      return false;
    });
    const value: IEnvironmentInput["source"] = { type: "environment", id: node.id, entries,
      couplings: node.field("couplings")?.value, lightSets: node.field("lightSets")?.value, seed: node.field("seed")?.value, frame: node.field("frame")?.value };
    return faults.length
      ? { success: false, value, errors: faults }
      : { success: true, value };
  });
  if (root.value === null)
    return {
      success: false,
      value: null,
      errors: root.success ? [] : root.errors,
      ...(root.warnings && { warnings: root.warnings }),
    };
  const source = root.value;
  // One node stands for each entry's use of one model.
  type Use = IPathTree<string, IEnvironmentInput.IModel>;
  const models: Use = { next: new Map() };
  // Draws are occurrence-specific. Unseeded entries may share a resolved
  // model, but each opening and actuator still owns its pose below.
  const shared: Use | undefined = source.seed === undefined && source.entries.length > 1
    ? { next: new Map() }
    : undefined;
  const unavailable: string[] = [];
  const requested = new Set<Use>();
  const errors: IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">[] = root.success
    ? []
    : [...root.errors];
  for (const entry of source.entries) {
    let missing: boolean = false;
    const body = entry.content;
    const kind = environmentKind(body.type);
    const use = (ref: Reference): Use => pathNode(
      models,
      placedModelPath(entry.id, ref),
    );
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
    for (const { model, stands } of kind.models?.(body) ?? [])
      if (stands) note(model, { ...stands, path: ["entries", entry.id, "content", ...stands.path] });
      else refs.push(model);
    const owners = [
      ...scope,
      { type: "environment", id: source.id },
      { type: entry.type, id: entry.id },
    ];
    for (const ref of refs) {
      const target = ref.type === "reference" ? ref.target : ref.type;
      const node: Use = use(ref);
      if (requested.has(node)) continue;
      requested.add(node);
      const address = request.run<readonly IAutoMovieCompilerOwner[], "reference">(
        { selection },
        (context) => {
          const chain = ref.type === "reference" && ref.scope
            ? ref.scope
            : owners;
          for (let n: number = chain.length; n >= 0; --n) {
            const path = chain.slice(0, n);
            if (context.member(target, ref.id, path))
              return { success: true, value: path };
            if (ref.type !== "reference" || ref.scope) break;
          }
          return {
            success: false,
            value: null,
            errors: [
              familyFinding(
                "environment.model",
                "reference",
                ["entries", entry.id, "content"],
                ref.id,
                "Missing placed model.",
                "Select a model in lexical scope.",
              ),
            ],
          };
        },
      );
      if (!address.success) {
        errors.push(...address.errors);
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
      const model = request.model;
      if (!bound(model)) throw new Error("Missing installed model service");
      function dependency(
        error: IAutoMovieCompilerFinding,
        path?: IEnvironmentKind.Path,
      ): void {
        if (!path) {
          errors.push({ ...error, kind: "dependency", causes: [error] });
          return;
        }
        const located = request.run<never, "dependency">({ selection }, () => ({
          success: false,
          value: null,
          errors: [
            familyFinding(
              error.producer,
              "dependency",
              [...path, ...error.segments],
              null,
              error.reason,
              error.fix,
              error.expected,
            ),
          ],
        }));
        if (!located.success) for (const at of located.errors)
          errors.push(at.kind === "dependency" ? { ...error, kind: "dependency", path: at.path, segments: at.segments,
            sources: at.sources, causes: [error] } : at);
      }
      // Every product of a model repeats what is wrong with the model.
      const told = new Set<string>();
      function hand(found: readonly IAutoMovieCompilerFinding[]): void {
        const rows = drawn.get(node);
        for (const e of found) {
          const key: string = JSON.stringify([
            e.producer,
            e.segments,
            e.reason,
          ]);
          if (told.has(key)) continue;
          told.add(key);
          if (rows)
            for (const row of rows) dependency(e, [...row.path, "model"]);
          else dependency(e);
        }
      }
      const needsParts: boolean =
        !structural ||
        body.type === "furnishing" ||
        body.type === "building" ||
        body.type === "carrier" ||
        (drawn.get(node) ?? []).some(({ values, open }) => values !== undefined || (open?.length ?? 0) > 0);
      // What stands still reads no joints, so it keeps its own copy.
      const common = shared && pathNode(shared,
        [kind.still ? "still" : "jointed", needsParts ? "full" : "structural", target, ref.id, ...ownerPath(address.value)]);
      let base = common?.value;
      if (!base) {
        const publication = model[ENVIRONMENT_MODEL](
          { target, id: ref.id, scope: address.value },
          seed,
          !needsParts,
        );
        if (!publication.success) hand(publication.errors);
        if (publication.value === null) {
          missing = true;
          continue;
        }
        const scene = needsParts
          ? model.product(publication.value, { type: "scene" })
          : null;
        const affordances = needsParts
          ? null
          : model.product(publication.value, { type: "affordances" });
        const fixed = model.product(publication.value, { type: "fixedParts" });
        const joints = kind.still
          ? { success: true as const, value: [] }
          : model.product(publication.value, { type: "joints" });
        const rig = kind.still
          ? { success: true as const, value: null }
          : model.product(publication.value, { type: "statedRig" });
        const solids = model.product(publication.value, { type: "solids" });
        for (const result of [scene, affordances, fixed, joints, rig, solids])
          if (result !== null && !result.success) hand(result.errors);
        const resolvedScene: IAutoMovieModel | null = scene !== null
          ? scene.value
          : affordances?.value !== null && affordances?.value !== undefined
            ? {
                id: publication.value.model.id,
                name: publication.value.model.name,
                origin: "generated",
                parts: [],
                materials: [],
                body: null,
                affordances: [...affordances.value],
                asset: null,
              }
            : null;
        if (
          resolvedScene === null ||
          fixed.value === null ||
          joints.value === null ||
          solids.value === null
        ) {
          missing = true;
          continue;
        }
        base = { publication: publication.value, scene: resolvedScene, fixed: fixed.value,
          joints: joints.value, laws: statedLaws(joints.value, rig.value), solids: solids.value };
        if (common) common.value = base;
      }
      if (!base) {
        missing = true;
        continue;
      }
      const poses = new Map<string, IEnvironmentInput.IModel>();
      const drives = new Map<string, Record<string, readonly number[]>>();
      const drivePaths = new Map<string, IEnvironmentKind.Path>();
      const { joints } = base;
      for (const { name, path, values, open } of drawn.get(node) ?? []) {
          if (!values && !open?.length) continue;
          drivePaths.set(name, [...path, "values"]);
          // A value past a stop holds at the stop. One of no joint is told where the opening is filled.
          drives.set(
            name,
            Object.fromEntries(
              joints.flatMap((joint): [string, readonly number[]][] => {
                const range = joint.axes[0]?.range;
                // What opens stands at the farther end of its travel where nothing else is stated.
                const asked: number | undefined = values && Object.hasOwn(values, joint.id)
                  ? values[joint.id]
                  : range && open?.includes(joint.id)
                    ? Math.abs(range[0]) > Math.abs(range[1]) ? range[0] : range[1]
                    : undefined;
                if (asked === undefined) return [];
                const [least, most] = range ?? [-Infinity, Infinity];
                const value: number = Math.min(most, Math.max(least, asked));
                if (value !== asked) {
                  const outside = request.run<never, AutoMovieEnvironmentFindingKind>(
                    { selection },
                    () => ({
                      success: false,
                      value: null,
                      errors: [
                        environmentFinding(
                          "environment.opening",
                          new EnvironmentFault(
                            [...path, "values", joint.id],
                            `Panel ${joint.id} outside its travel`,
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
                  if (!outside.success) errors.push(...outside.errors);
                }
                return [[joint.id, [value]]];
              }),
            ),
          );
      }
      if (drives.size) {
        const reader = model.prepare(base.publication, {
          tables: ["pose"],
          sites: [],
        });
        if (!reader.success) hand(reader.errors);
        if (reader.value !== null) for (const [name, state] of drives) {
          const result = reader.value.read({ type: "pose", state });
          if (!result.success)
            for (const e of result.errors) dependency(e, drivePaths.get(name));
          if (result.value !== null)
            poses.set(name, environmentPose(base, result.value));
        }
      }
      node.value = poses.size ? { ...base, poses } : base;
    }
    if (missing) unavailable.push(entry.id);
  }
  return errors.length
    ? { success: false, value: { source, scope, models, unavailable }, errors }
    : { success: true, value: { source, scope, models } };

  function bound(model: IAutoMovieCompilerModel): model is Binding {
    return ENVIRONMENT_MODEL in model;
  }
}
