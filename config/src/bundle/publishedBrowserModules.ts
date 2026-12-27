import { prepareBrowserResolver } from "../internal/bundle/prepareBrowserResolver.ts";
import { workspacePackages } from "../internal/bundle/workspacePackages.ts";

/**
 * Resolve browser imports against the entries a workspace publishes.
 *
 * @param root The consumer's folder. Follow only its runtime dependencies.
 */
export function publishedBrowserModules(
  root: string,
): (specifier: string, kind: "import" | "require") => string {
  return prepareBrowserResolver(workspacePackages(root, "none"));
}
