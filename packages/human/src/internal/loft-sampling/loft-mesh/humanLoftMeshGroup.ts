import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

/**
 * Start a named group: triangles emitted from now on belong to it.
 *
 * Re-entering a name already used starts a new range under the same name;
 * `split` merges ranges by name.
 */
export function humanLoftMeshGroup(
  context: IAutoMovieHumanLoftMesh.IContext,
  name: string,
): void {
  const last: IGroupLast | undefined =
    context.groups[context.groups.length - 1];

  // An empty previous range is replaced rather than kept.
  if (last !== undefined && last.start === context.indices.length)
    context.groups.pop();
  if (context.groups[context.groups.length - 1]?.name !== name)
    context.groups.push({ name, start: context.indices.length });
}

interface IGroupLast {
  name: string;
  start: number;
}
