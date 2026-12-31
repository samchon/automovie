import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMember } from "../records/inputs/IMember";
import type { ISelection } from "../records/inputs/ISelection";
import { collectionKey } from "../records/inputs/collectionKey";
import { rootKey } from "../records/inputs/rootKey";
import type { publicationCopies } from "../records/publicationCopies";
import type { ICursor } from "./ICursor";
import type { IDeclared } from "./IDeclared";
import { advance } from "./advance";
import { orderFindings } from "./orderFindings";
import { renderPath } from "./renderPath";

// MLIR 7d9aa87dfaff mlir/include/mlir/IR/BuiltinLocationAttributes.td:31–48,
// 162–180. Apply each call chain at publication, including nested causes.
/**
 * @reference [MLIR](https://github.com/llvm/llvm-project): the locations of a call
 * chain
 */
export function report<Value, Kind extends string, Fallback>(
  forest: IDeclared,
  site: IAutoMovieCompilerRequest.ISite,
  result: IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>,
  admitted?: Pick<IMember, "type" | "id"> | null,
  publication?: ReturnType<typeof publicationCopies>,
): IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind>, Fallback> {
  if (result.success && !result.warnings) return result;
  const selection: ISelection = {};
  const local = admitted === undefined ? site.local : admitted;
  const address: IAutoMovieCompilerRequest.ISite["selection"] = site.selection
    ?? (local ? { target: local.type, id: local.id } : undefined);
  const member: IMember | undefined = address && forest.collections
    .get(collectionKey(address.target, address.scope))?.members.get(address.id);
  const root: ICursor["root"] = member &&
    forest.roots.get(rootKey(forest.kinds, member.scope[0] ?? member));
  const selected: ICursor = {
    root,
    data: member?.data,
    scope: member ? [...member.scope, { type: member.type, id: member.id }] : [],
    sources: [...(site.sources ?? []), ...(member?.sources ?? [])],
    segments: site.segments ?? [],
    iterations: site.iterations ?? [],
  };
  const origin: ICursor = site.sourcePath?.length
    ? advance(forest, selected, [], selection, undefined, site.sourcePath, publication?.trial)
    : selected;
  // Ordinals only affect publication. Keep the public path and cached finding unchanged.
  let ordered: Map<IAutoMovieCompilerFinding, IAutoMovieCompilerFinding> | undefined;
  function compare(a: IAutoMovieCompilerFinding, b: IAutoMovieCompilerFinding): number {
    publication?.trial.debit("operations");
    return orderFindings(ordered?.get(a) ?? a, ordered?.get(b) ?? b);
  }
  function locate<K extends string>(
    input: IAutoMovieCompilerRegistry.IRelative<K>, parent: ICursor,
  ): IAutoMovieCompilerFinding<K> {
    publication?.trial.debit("operations");
    const { via, causes, ...relative } = input;
    let cursor: ICursor = parent;
    for (const hop of via ?? [])
      cursor = advance(forest, cursor, hop.segments, selection, hop.iteration, hop.sourcePath, publication?.trial);
    const at: ICursor = advance(forest, cursor, input.segments, selection, undefined, input.segments, publication?.trial);
    const result: IAutoMovieCompilerFinding<K> = {
      ...relative,
      path: renderPath(at.segments),
      segments: at.segments,
      sources: at.sources,
      iterations: at.iterations,
      value: input.value === null && input.segments.length && at.data !== undefined
        ? at.data
        : input.value,
      ...(causes && { causes: causes.map((cause) => locate(cause, cursor)).sort(compare) }),
    };
    if (at.ordinal !== undefined)
      (ordered ??= new Map()).set(result, {
        ...result, segments: [...at.segments.slice(0, -1), at.ordinal],
      });
    return result;
  }
  function publish(
    items: readonly IAutoMovieCompilerRegistry.IRelative<Kind>[],
  ): IAutoMovieCompilerFinding<Kind>[] {
    const located = items.map((item) => locate(item, origin)).sort(compare);
    return publication ? publication.clone(located) : structuredClone(located);
  }
  const warnings: readonly IAutoMovieCompilerFinding<Kind>[] | undefined = result.warnings &&
    publish(result.warnings);
  return result.success
    ? { success: true, value: result.value, warnings }
    : {
        success: false,
        value: result.value,
        errors: publish(result.errors),
        ...(warnings && { warnings }),
      };
}
