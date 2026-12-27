import type { SourceFile } from "typescript/ast";
import {
  SymbolFlags,
  type Checker,
  type Symbol as ExportedSymbol,
  type Project,
} from "typescript/sync";

/**
 * List what a program can call or read through the root of a package: its functions,
 * constants and classes, each with the namespaces before it. A type has no use of its
 * own that a name shows, since a value that has it carries it along.
 *
 * @param project The program of the packages.
 * @param root The file of the root.
 */
export function listPublicNames(project: Project, root: string): string[] {
  const checker: Checker = project.checker;
  const source: SourceFile | undefined = project.program.getSourceFile(root);
  const entry: ExportedSymbol | undefined = source &&
    checker.getSymbolAtLocation(source);
  if (entry === undefined) throw new Error(`Missing module ${root}`);
  const names: string[] = [];

  function visit(
    module: ExportedSymbol,
    path: readonly string[],
    within: readonly number[],
  ): void {
    for (const member of checker.getExportsOfModule(module)) {
      const target: ExportedSymbol = member.flags & SymbolFlags.Alias
        ? checker.getAliasedSymbol(member)
        : member;
      const name: string[] = [...path, member.name];
      if (target.flags & SymbolFlags.Value & ~SymbolFlags.Module)
        names.push(name.join("."));
      // A namespace that exports itself ends there.
      if (target.flags & SymbolFlags.Module && !within.includes(target.id))
        visit(target, name, [...within, target.id]);
    }
  }
  visit(entry, [], [entry.id]);
  return names.sort((a: string, b: string): number => (a < b ? -1 : 1));
}
