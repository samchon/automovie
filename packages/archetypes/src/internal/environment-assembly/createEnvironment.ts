import {
  AutoMovieEngineBuiltEnvironmentWorkflow,
  AutoMovieEngineProductionValidation,
  AutoMovieEngineProp,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSubjects,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieClip,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentItem,
  IAutoMovieEnvironmentModule,
  IAutoMovieEnvironmentRecipe,
  IAutoMovieEnvironmentSupportReport,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMoviePropSpec,
  IAutoMovieResult,
  IAutoMovieSpace,
  IAutoMovieStageSetPiece,
  IAutoMovieSubjectContribution,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieWallMount,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { environmentItemPath as itemPath } from "./environmentItemPath";
import { requireEnvironmentFrame } from "./requireEnvironmentFrame";
import { requireEnvironmentPath as requirePath } from "./requireEnvironmentPath";
import { requireUniqueEnvironmentIds as requireUnique } from "./requireUniqueEnvironmentIds";
import { requireValidEnvironment as requireValid } from "./requireValidEnvironment";

/**
 * Place typed modules and prepare the stage and runtime pieces a shot uses.
 *
 * Item keys are stable within the recipe. References address an item's origin
 * or its named anchors. Each module is evaluated once after its inputs resolve.
 * Emitted arrays keep source item order even when a reference is forward.
 *
 * @param recipe Named items, optional seed and optional rigid world frame.
 * @returns The stage set and space, compile runtime records, architectural
 *   records, named world frames, the support of every set piece, judged
 *   against the merged space, the other pieces, the walls furnishing relations
 *   hung pieces on and each building's own sweep at its placement height, and
 *   where each building opening's moving leaf meets a staged piece.
 * @throws {Error} For malformed identity or placement, missing or cyclic
 *   references, conflicting emitted identities or invalid support or prop
 *   declarations.
 */
export function createEnvironment(
  recipe: IAutoMovieEnvironmentRecipe,
): IAutoMovieResult<IAutoMovieEnvironment, IAutoMovieError, IAutoMovieEnvironment | null> {
  type Frame = IAutoMovieResult<IAutoMovieTransform, IAutoMovieError, null>;
  requirePath(recipe.id, "$input.id");
  const root: IAutoMovieTransform =
    recipe.frame ?? AutoMovieEngineTransform.identity();
  requireEnvironmentFrame(root, "$input.frame");

  const items: Map<string, IAutoMovieEnvironmentItem> = new Map(
    Object.entries(recipe.items),
  );
  for (const key of items.keys()) {
    if (key.includes("/"))
      throw new Error(
        `${itemPath(key)}: item keys must be single path segments`,
      );
    requirePath(key, itemPath(key));
  }

  const frames: Map<string, Frame> = new Map();
  const resolved: Map<string, IAutoMovieEnvironmentModule.IResult> = new Map();
  const stack: Set<string> = new Set();

  /**
   * Read a referenced item's origin or named anchor with the caller's
   * diagnostic path.
   */
  function anchor(reference: string, caller: string): Frame {
    requirePath(reference, caller);
    const separator: number = reference.indexOf("/");
    const key: string =
      separator === -1 ? reference : reference.slice(0, separator);
    if (separator === -1) return place(key, caller);
    const name: string = reference.slice(separator + 1);
    const item = resolve(key, caller);
    if (!item.success) return item;
    const entries: IAutoMovieEnvironmentContribution["anchors"] = item.value.anchors;
    if (entries === undefined || !Object.hasOwn(entries, name))
      throw new Error(`${caller}: unknown environment anchor "${reference}"`);
    return { success: true, value: entries[name]!, warnings: item.warnings };
  }

  /**
   * Require a declared item, keeping the referring source path in a refusal.
   */
  function requireItem(key: string, caller: string): IAutoMovieEnvironmentItem {
    const item: IAutoMovieEnvironmentItem | undefined = items.get(key);
    if (item === undefined)
      throw new Error(`${caller}: unknown environment item "${key}"`);
    return item;
  }

  /**
   * Track one active dependency and release it even when a producer refuses.
   */
  function withTask<Value>(
    task: string,
    caller: string,
    run: () => Value,
  ): Value {
    if (stack.has(task))
      throw new Error(
        `${caller}: environment reference cycle ${[...stack, task].join(" -> ")}`,
      );
    stack.add(task);
    try {
      return run();
    } finally {
      stack.delete(task);
    }
  }

  /**
   * Resolve an item's world pose independently of geometry built at that pose.
   */
  function place(key: string, caller: string): Frame {
    const existing: Frame | undefined = frames.get(key);
    if (existing !== undefined) return existing;
    const task: string = `${key}/placement`;
    const item: IAutoMovieEnvironmentItem = requireItem(key, caller);
    const located = withTask(task, caller, (): Frame => {
      const path: string = itemPath(key);
      const at: IAutoMovieEnvironmentItem["at"] = item.at;
      const localOrigin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let offset: IAutoMovieVector3 = localOrigin;
      let parent: IAutoMovieTransform = root;
      let warnings: readonly IAutoMovieError[] | undefined;
      if (at !== undefined) {
        // Tagged and saved untagged anchor placements both name an anchor, which an absolute point never has.
        if (at.anchor !== undefined) {
          offset = at.offset ?? localOrigin;
          const reference = anchor(at.anchor, `${path}.at`);
          if (!reference.success) return reference;
          parent = reference.value;
          warnings = reference.warnings;
        } else offset = { x: at.x, y: at.y, z: at.z };
      }
      const local: IAutoMovieTransform = AutoMovieEngineTransform.of(
        offset,
        item.rotation ?? AutoMovieEngineQuaternion.identity(),
      );
      requireEnvironmentFrame(local, `${path}.placement`);
      const frame: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
        parent,
        local,
      );
      requireEnvironmentFrame(frame, `${path}.frame`);
      return { success: true, value: frame, warnings };
    });
    frames.set(key, located);
    return located;
  }

  /**
   * Resolve one contribution, evaluating its definition at most once.
   */
  function resolve(
    key: string,
    caller: string,
  ): IAutoMovieEnvironmentModule.IResult {
    const existing: IAutoMovieEnvironmentModule.IResult | undefined =
      resolved.get(key);
    if (existing !== undefined) return existing;
    const item: IAutoMovieEnvironmentItem = requireItem(key, caller);
    const located = place(key, caller);
    const task: string = `${key}/use`;
    const path: string = itemPath(key);
    const result = withTask(task, caller, (): IAutoMovieEnvironmentModule.IResult => {
      if (!located.success) return located;
      const id: string = `${recipe.id}/${key}`;
      const contribution = item.use({
        id,
        frame: located.value,
        seed:
          recipe.seed === undefined
            ? undefined
            : deriveArchetypeSeed(recipe.seed, id),
        anchor: (reference: string): Frame => anchor(reference, `${path}.use`),
      });
      if (!contribution.success) return contribution;
      for (const [name, value] of Object.entries(contribution.value.anchors ?? {})) {
        const anchorPath: string = `${path}.anchors[${JSON.stringify(name)}]`;
        requirePath(name, anchorPath);
        requireEnvironmentFrame(value, anchorPath);
      }
      return contribution;
    });
    resolved.set(key, result);
    return result;
  }

  const anchors: Array<readonly [string, IAutoMovieTransform]> = [];
  const contributions: IAutoMovieEnvironmentContribution[] = [];
  const objectMotions: IAutoMovieClip[] = [];
  const mounts: IAutoMovieWallMount[] = [];
  const buildings: IAutoMovieEnvironmentSupportReport.IBuilding[] = [];
  const errors: Set<IAutoMovieError> = new Set();
  const warnings: Set<IAutoMovieError> = new Set();
  for (const key of items.keys()) {
    const contribution = resolve(key, itemPath(key));
    for (const warning of contribution.warnings ?? []) warnings.add(warning);
    if (!contribution.success) {
      for (const error of contribution.errors) errors.add(error);
      continue;
    }
    const placed = frames.get(key)!;
    if (!placed.success) throw new Error(`Missing placement for ${key}`);
    const frame: IAutoMovieTransform = placed.value;
    const item: IAutoMovieEnvironmentContribution = contribution.value;
    anchors.push([key, frame]);
    for (const [name, value] of Object.entries(item.anchors ?? {}))
      anchors.push([`${key}/${name}`, value]);
    contributions.push(item);
    for (const clip of item.objectMotions ?? []) objectMotions.push(clip);
    mounts.push(...(item.mounts ?? []));

    // A building's sweep grounds its bodies at its own placement height.
    for (const environment of item.builtEnvironments ?? [])
      buildings.push({ environment, groundY: frame.translation.y });
  }
  if (errors.size !== 0 && contributions.length === 0)
    return { success: false, value: null, errors: [...errors], warnings: [...warnings] };

  const merged: IAutoMovieSubjectContribution =
    AutoMovieEngineSubjects.mergeContributions(contributions);
  const set: readonly IAutoMovieStageSetPiece[] = merged.set ?? [];
  const props: readonly IAutoMoviePropSpec[] = merged.props ?? [];
  const builtEnvironments: readonly IAutoMovieBuiltEnvironment[] =
    merged.builtEnvironments ?? [];
  const models: Map<string, IAutoMovieModel> = new Map();
  for (const model of merged.models ?? []) {
    const prior: IAutoMovieModel | undefined = models.get(model.id);
    if (prior !== undefined && prior !== model)
      throw new Error(`$input.models: conflicting model "${model.id}"`);
    if (model.id.trim().length === 0)
      throw new Error("$input.models: model id must be nonblank");
    models.set(model.id, model);
  }
  requireUnique(
    set,
    (piece: IAutoMovieStageSetPiece): string => piece.node,
    "set",
  );
  requireUnique(
    builtEnvironments,
    (environment: IAutoMovieBuiltEnvironment): string => environment.id,
    "builtEnvironments",
  );
  requireUnique(
    objectMotions,
    (clip: IAutoMovieClip): string => clip.id,
    "objectMotions",
  );
  const piecesByModel: Map<string, number> = new Map();
  for (const piece of set)
    piecesByModel.set(piece.model, (piecesByModel.get(piece.model) ?? 0) + 1);
  for (const prop of props) {
    if (models.get(prop.node) !== prop.model)
      throw new Error(
        `$input.props: prop "${prop.node}" must publish its own model in the runtime`,
      );
    if (piecesByModel.get(prop.node) !== 1)
      throw new Error(
        `$input.props: prop "${prop.node}" must have exactly one staged model occurrence`,
      );
  }
  if (props.length !== 0)
    requireValid(
      AutoMovieEngineProp.validatePropPlacements({
        set,
        props,
        builtEnvironments,
      }),
    );

  const spaces: readonly IAutoMovieSpace[] = merged.spaces ?? [];
  requireUnique(spaces, (space: IAutoMovieSpace): string => space.id, "spaces");
  const space: IAutoMovieSpace | undefined =
    spaces.length !== 0
      ? AutoMovieEngineBuiltEnvironmentWorkflow.mergeAutoMovieSpaces(
          recipe.id,
          spaces,
        )
      : undefined;
  if (space !== undefined)
    requireValid(AutoMovieEngineProductionValidation.validateSpace({ space }));

  const worldIds: ReadonlyArray<
    readonly [string, readonly { readonly id: string }[] | undefined]
  > = [
    ["surfaces", merged.surfaces],
    ["landmarks", merged.landmarks],
    ["routes", merged.routes],
    ["effectRecipes", merged.effectRecipes],
    ["effectZones", merged.effectZones],
    ["instanceSets", merged.instanceSets],
  ];
  for (const [label, values] of worldIds)
    requireUnique(
      values ?? [],
      (value: { readonly id: string }): string => value.id,
      `world.${label}`,
    );

  const value: IAutoMovieEnvironment = {
    stage: {
      set: [...set],
      ...(space !== undefined ? { space } : {}),
    },
    runtime: {
      models: [...models.values()],
      props,
      objectMotions,
      world: {
        id: recipe.id,
        units: "meter",
        surfaces: [...(merged.surfaces ?? [])],
        landmarks: [...(merged.landmarks ?? [])],
        routes: [...(merged.routes ?? [])],
        effectRecipes: [...(merged.effectRecipes ?? [])],
        effectZones: [...(merged.effectZones ?? [])],
        instanceSets: [...(merged.instanceSets ?? [])],
      },
    },
    anchors: Object.fromEntries(anchors),
    builtEnvironments,
    support: AutoMovieEngineBuiltEnvironmentWorkflow.environmentSupportReport({
      set,
      models: [...models.values()],
      props,
      ...(space !== undefined ? { space } : {}),
      mounts,
      buildings,
    }),
    clearance:
      AutoMovieEngineBuiltEnvironmentWorkflow.environmentOpeningClearance({
        set,
        models: [...models.values()],
        buildings: builtEnvironments,
      }),
  };
  return errors.size === 0
    ? { success: true, value, warnings: [...warnings] }
    : { success: false, value, errors: [...errors], warnings: [...warnings] };
}
