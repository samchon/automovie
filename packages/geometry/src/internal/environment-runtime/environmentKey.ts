import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import type { IEnvironmentInput } from "./IEnvironmentInput";

/**
 * Tell one input of a layout from another. A placed model stands there by its publication,
 * by whether its joints are read and by the states at which it stands, so that none of
 * its meshes is read.
 */
export function environmentKey(
  { source, scope, models, unavailable }: IEnvironmentInput,
): object {
  return { source, scope, unavailable, models: nameTree(models) };
}

interface INamed {
  readonly key: string;
  readonly id: string;
  readonly name: string;
  readonly joints: number;
  readonly laws: number;
  readonly poses: ReadonlyMap<string, IAutoMovieModelReader.IState | undefined>;
}

function nameTree(
  { value, next }: IPathTree<string, IEnvironmentInput.IModel>,
): IPathTree<string, INamed> {
  return {
    ...(value && { value: nameModel(value) }),
    next: new Map([...next].map(([step, node]) => [step, nameTree(node)])),
  };
}

function nameModel(
  { publication: { key, model }, joints, laws, poses }: IEnvironmentInput.IModel,
): INamed {
  return {
    key,
    // The key of a publication leaves both labels out, and the layout shows them.
    id: model.id,
    name: model.name,
    joints: joints.length,
    laws: laws.length,
    poses: new Map([...poses ?? []].map(([name, { state }]) => [name, state])),
  };
}
