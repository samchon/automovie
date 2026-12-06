import { createRequire } from "node:module";
import * as path from "node:path";

/** Resolve a dependency from the production package. */
export function loadProductionDependency<T = unknown>(
  root: string,
  id: string,
): T {
  const load: NodeJS.Require = createRequire(path.join(root, "package.json"));
  try {
    return load(id);
  } catch (error) {
    let resolved: string;
    try {
      resolved = load.resolve(id);
    } catch {
      throw new Error(
        `${id} is not installed in ${root}. Add it to the production's dependencies.`,
        { cause: error },
      );
    }
    throw new Error(`Could not load ${id} at ${resolved}`, { cause: error });
  }
}
