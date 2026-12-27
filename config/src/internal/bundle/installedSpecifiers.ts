import type { IWorkspacePackage } from "./IWorkspacePackage";
import { escapePattern } from "./escapePattern.ts";
import { workspacePackages } from "./workspacePackages.ts";

/**
 * The specifiers that can name an installed package: those the tested package
 * and the workspace packages it reaches declare, or `null` when none exist.
 *
 * A callback costs a round trip to esbuild's process, so the workspace's own
 * imports, most of the program, must not match.
 */
export function installedSpecifiers(root: string): RegExp | null {
  const names: Set<string> = new Set(
    workspacePackages(root).flatMap(
      ({ installed }: IWorkspacePackage): string[] => installed,
    ),
  );
  // Every suite imports Vitest, which Node resolves from the bundle's folder.
  names.delete("vitest");
  if (names.size === 0) return null;
  return new RegExp(
    `^(?:${[...names].map(escapePattern).join("|")})(?:/|$)`,
  );
}
