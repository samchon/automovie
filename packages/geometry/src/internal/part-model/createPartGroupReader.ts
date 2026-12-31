import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { expandPartGroups } from "./expandPartGroups";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/**
 * Expand an assembly once in this declaration walk. A parent may inspect
 * its child's generated exports before that child binds. Only the binding
 * of the child reports its findings, at each occurrence's own path.
 */
export function createPartGroupReader() {
  let known: Map<IAutoMoviePartAssembly, {
    readonly part: IAutoMoviePartAssembly;
    readonly findings: readonly Finding[];
  } | null> | undefined;
  return function read(
    assembly: IAutoMoviePartAssembly, tell?: (finding: Finding) => void,
  ): IAutoMoviePartAssembly {
    if (!assembly.groups && !assembly.childDrawings && !assembly.forwardGroups) return assembly;
    known ??= new Map();
    let expanded = known.get(assembly);
    if (!expanded) {
      known.set(assembly, null);
      const findings: Finding[] = [];
      const part = expandPartGroups(assembly, (entry) => findings.push(entry),
        (child) => known!.get(child) === null ? undefined : read(child));
      expanded = { part, findings };
      known.set(assembly, expanded);
    }
    if (tell) for (const finding of expanded.findings) tell(finding);
    return expanded.part;
  };
}
