import * as fs from "node:fs";
import * as path from "node:path";

import type { IAutoMovieCliWorkspaceRequest } from "../../scaffold/IAutoMovieCliWorkspaceRequest";
import type { ICliManifest } from "../ICliManifest";
import { PACKAGE_ROOT } from "../PACKAGE_ROOT";
import { readCliManifest } from "../readCliManifest";
import type { IWorkspaceSource } from "./IWorkspaceSource";
import { completeScaffoldWorkspace } from "./completeScaffoldWorkspace";
import { findLinkedSiblings } from "./findLinkedSiblings";

/**
 * Read packaged catalog settings and apply them to the requested workspace.
 *
 * `yaml` loads on the first rendered workspace, not with the package, so a
 * caller that only checks a name or an instruction path never loads it.
 */
export function renderScaffoldWorkspace(
  workspace: IAutoMovieCliWorkspaceRequest.Input,
  packageRoot: string = PACKAGE_ROOT,
  prepared?: IWorkspaceSource,
): string {
  const settings: IScaffoldSettings = JSON.parse(
    fs.readFileSync(
      path.join(packageRoot, "generated", "pnpm-workspace.json"),
      "utf8",
    ),
  );
  const manifest: ICliManifest = readCliManifest(packageRoot);
  const catalogs: Record<string, Record<string, string>> = {
    automovie: Object.fromEntries(
      settings.automovie.map((name: string) => [name, `^${manifest.version}`]),
    ),
    ...settings.catalogs,
  };
  if (workspace.type === "create") {
    const { stringify }: typeof import("yaml") = require("yaml");
    return stringify({
      ...(workspace.kind === "workspace"
        ? { packages: ["movies/*", "packages/*"] }
        : {}),
      catalogs,
      allowBuilds: settings.allowBuilds,
    });
  }
  return completeScaffoldWorkspace(
    workspace.source,
    catalogs,
    (specifiers: readonly string[]): ReadonlyMap<string, string> =>
      findLinkedSiblings(workspace.directory, specifiers),
    workspace.member,
    prepared,
  );
}

/**
 * The SDK's packages, the ranges of the packages they and the starters need,
 * and the build policy for those.
 */
interface IScaffoldSettings {
  automovie: string[];
  catalogs: Record<string, Record<string, string>>;
  allowBuilds: Record<string, boolean>;
}
