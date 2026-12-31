import type { IAutoMovieModelReader } from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { installationKey } from "./installationKey";

/**
 * Tell one input of a layout from another. A placed model stands there by its publication,
 * by whether its joints are read and by the states at which it stands, so that none of
 * its meshes is read.
 */
export function environmentKey(
  {
    source,
    scope,
    models,
    postures,
    unavailable,
    parts,
    riding,
    layouts,
    ways,
    spaceSights,
    spaceLinks,
    spaceStationAnchors,
    spaceStations,
    kinds,
  }: IEnvironmentInput,
): object {
  return { source, scope, unavailable, models: nameTree(models),
    ...(postures && { postures: Array.from(postures, ([id, { sample, frame, slide }]) =>
      [id, sample.state, frame, slide]) }),
    ...(ways && { ways: ways.map(({ path, track, sections }) => ({
      path, track, sections: sections.map((section) => section.source),
    })) }),
    ...(parts && { parts: parts.map(({ model, installation, ...rest }) => ({
      ...rest, model: nameModel(model), ...(installation && { installation: installationKey(installation) }),
    })) }),
    ...(riding?.length && { riding }),
    ...(layouts && { layouts: layouts.map(({ path, frame, iterations, input }) => ({
      path, frame, iterations, input: input.key ?? environmentKey(input),
    })) }),
    ...(spaceSights && { spaceSights }),
    ...(spaceLinks?.length && { spaceLinks }),
    ...(spaceStationAnchors?.length && { spaceStationAnchors }),
    ...(spaceStations?.length && { spaceStations }),
    ...(kinds?.size ? { kinds: [...kinds.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)) } : {}),
  };
}

interface INamed {
  readonly key: string;
  readonly id: string;
  readonly name: string;
  readonly joints: number;
  readonly controls: IEnvironmentInput.IModel["controls"];
  readonly laws: number;
  readonly poses: ReadonlyMap<string, IAutoMovieModelReader.IState | undefined>;
}

function nameTree(
  root: IPathTree<string, IEnvironmentInput.IModel>,
): IPathTree<string, INamed> {
  const outRoot: IPathTree<string, INamed> = {
    ...(root.value && { value: nameModel(root.value) }),
    next: new Map(),
  };
  const stack: {
    readonly iter: Iterator<readonly [string, IPathTree<string, IEnvironmentInput.IModel>]>;
    readonly target: Map<string, IPathTree<string, INamed>>;
  }[] = [{ iter: root.next[Symbol.iterator](), target: outRoot.next }];
  while (stack.length) {
    const top = stack[stack.length - 1]!;
    const step = top.iter.next();
    if (step.done) {
      stack.pop();
      continue;
    }
    const [key, child] = step.value;
    const namedChild: IPathTree<string, INamed> = {
      ...(child.value && { value: nameModel(child.value) }),
      next: new Map(),
    };
    top.target.set(key, namedChild);
    if (child.next.size)
      stack.push({ iter: child.next[Symbol.iterator](), target: namedChild.next });
  }
  return outRoot;
}

function nameModel(
  { publication: { key, model }, joints, laws, poses, controls }: IEnvironmentInput.IModel,
): INamed {
  const namedPoses: Map<string, IAutoMovieModelReader.IState | undefined> = new Map();
  if (poses)
    for (const [name, entry] of poses)
      namedPoses.set(name, entry.state);
  return {
    key,
    // The key of a publication leaves both labels out, and the layout shows them.
    id: model.id,
    name: model.name,
    joints: joints.length,
    controls,
    laws: laws.length,
    poses: namedPoses,
  };
}
