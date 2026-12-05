import { IAutoMovieTransform } from "@automovie/interface";

/**
 * Read a required local transform by node ID from the supplied map.
 *
 * The returned transform is borrowed. If absent, the error names the ID and
 * diagnostic role. The default role describes a world-driver descendant.
 */
export function readLocal(
  localById: Map<string, IAutoMovieTransform>,
  id: string,
  role: string = "world driver descendant local transform",
): IAutoMovieTransform {
  const local: IAutoMovieTransform | undefined = localById.get(id);
  if (local === undefined)
    throw new Error(`${role} node "${id}" was not provided`);
  return local;
}
