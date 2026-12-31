import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieModel,
  IAutoMovieModelPublication,
} from "@automovie/interface";

import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";

/**
 * Give the rows of a layout the looks of other models with the same structure.
 *
 * Both lists name the same uses in one order. A row keeps its object where its model has
 * the same look. The answer is `null` where one former model has several successors. A
 * state that shows a changed form of its model, such as a cut one, cannot be bound.
 */
export function prepareLookBinding(
  before: readonly IEnvironmentInput.IModel[],
  after: readonly IEnvironmentInput.IModel[],
): prepareLookBinding.IBinding | null {
  type Model = IEnvironmentInput.IModel;
  if (before.length !== after.length) return null;
  const models: Model[] = [];
  const publications: Map<IAutoMovieModelPublication, Model> = new Map();
  // A prop shows its model under another id, but with the same list of parts.
  const shown: Map<IAutoMovieModel["parts"], {
    readonly model: Model;
    readonly changed: boolean;
  }> = new Map();
  for (const [i, old] of before.entries()) {
    const { key } = after[i]!.publication;
    const changed: boolean = old.publication.key !== key;
    const next: Model = changed ? after[i]! : old;
    const published: Model | undefined = publications.get(old.publication);
    const drawn = shown.get(old.scene.parts);
    if ((published && published.publication.key !== key) ||
      (drawn && drawn.model.publication.key !== key)) return null;
    // The model at rest precedes its poses, and a prototype shows the rest.
    if (!published) publications.set(old.publication, next);
    if (!drawn) shown.set(old.scene.parts, { model: next, changed });
    models.push(next);
  }

  const scenes: Map<IAutoMovieModel, IAutoMovieModel> = new Map();
  const lists: Map<IEnvironmentState["drawings"], IEnvironmentState["drawings"]> = new Map();
  return { models, state, placements };

  function sceneOf(old: IAutoMovieModel): IAutoMovieModel | undefined {
    const known: IAutoMovieModel | undefined = scenes.get(old);
    if (known) return known;
    const found = shown.get(old.parts);
    if (!found) return undefined;
    const next: IAutoMovieModel = found.model.scene;
    const scene: IAutoMovieModel = !found.changed ? old
      : next.id === old.id ? next : { ...next, id: old.id };
    scenes.set(old, scene);
    return scene;
  }

  function placements(
    rows: readonly IAutoMovieEnvironment.IPlacement[],
  ): IAutoMovieEnvironment.IPlacement[] | null {
    const out: IAutoMovieEnvironment.IPlacement[] = [];
    for (const row of rows) {
      if (row.model === null) {
        out.push(row);
        continue;
      }
      const next: Model | undefined = publications.get(row.model);
      if (!next) return null;
      out.push(next.publication === row.model ? row : { ...row, model: next.publication });
    }
    return out;
  }

  function state<Source extends prepareLookBinding.ISource>(source: Source): Source | null {
    const placed = placements(source.layout.placements);
    if (!placed) return null;
    let drawings: IEnvironmentState["drawings"] | undefined = lists.get(source.drawings);
    if (!drawings) {
      const generated: Set<string> = new Set();
      for (const { id, model } of source.layout.placements)
        if (model === null) generated.add(id);
      drawings = [];
      for (const row of source.drawings) {
        const model: IAutoMovieModel | undefined =
          generated.has(row.placement) ? row.model : sceneOf(row.model);
        if (!model) return null;
        drawings.push(model === row.model ? row : { ...row, model });
      }
      lists.set(source.drawings, drawings);
    }
    const props: IEnvironmentState["props"] = [];
    for (const row of source.props) {
      const model: IAutoMovieModel | undefined = sceneOf(row.model);
      if (!model) return null;
      props.push(model === row.model ? row : { ...row, model });
    }
    const instances: IEnvironmentState["instances"] = [];
    // Two prototypes can come to share a look or cease to, so list their models anew.
    const instanceModels: NonNullable<IEnvironmentState["instanceModels"]> = [];
    const keys: Set<string> = new Set();
    for (const row of source.instances) {
      let changed: boolean = false;
      const prototypes: IAutoMovieCompilerEnvironment.IPrototype[] = [];
      for (const prototype of row.prototypes) {
        const next: Model | undefined = publications.get(prototype.model);
        if (!next) return null;
        const { publication } = next;
        if (publication === prototype.model) prototypes.push(prototype);
        else {
          changed = true;
          prototypes.push({ ...prototype, model: publication });
        }
        const { key } = publication;
        if (keys.has(key)) continue;
        keys.add(key);
        instanceModels.push({ key, model: next.scene });
      }
      instances.push(changed ? { ...row, prototypes } : row);
    }
    return {
      ...source,
      layout: { ...source.layout, placements: placed },
      drawings,
      props,
      instances,
      ...(source.instanceModels && { instanceModels }),
    };
  }
}

export namespace prepareLookBinding {
  /** The lists of a layout, or of one entry in it, whose rows show models. */
  export interface ISource
    extends Pick<IEnvironmentState, "drawings" | "props" | "instances" | "instanceModels"> {
    readonly layout: { readonly placements: readonly IAutoMovieEnvironment.IPlacement[] };
  }

  export interface IBinding {
    /** The models that the bound rows show, in the order of the uses. */
    readonly models: readonly IEnvironmentInput.IModel[];

    /** The same layout with the new looks, or `null` where a row shows none of the models. */
    readonly state: <Source extends ISource>(state: Source) => Source | null;

    /** Rows of the same layout that are kept beside its state. */
    readonly placements: (
      rows: readonly IAutoMovieEnvironment.IPlacement[],
    ) => IAutoMovieEnvironment.IPlacement[] | null;
  }
}
