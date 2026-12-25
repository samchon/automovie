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
): IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind>, Fallback> {
  if (result.success && !result.warnings) return result;
  const selection: ISelection = {};
  const address: IAutoMovieCompilerRequest.ISite["selection"] = site.selection
    ?? (site.local && { target: site.local.type, id: site.local.id });
  const member: IMember | undefined = address && forest.collections
    .get(collectionKey(address.target, address.scope))?.members.get(address.id);
  const root: ICursor["root"] = member &&
    forest.roots.get(rootKey(forest.kinds, member.scope[0] ?? member));
  const origin: ICursor = {
    root,
    data: member?.data,
    scope: member ? [...member.scope, { type: member.type, id: member.id }] : [],
    sources: [...(site.sources ?? []), ...(member?.sources ?? [])],
    segments: site.segments ?? [],
    iterations: site.iterations ?? [],
  };
  function locate<K extends string>(
    input: IAutoMovieCompilerRegistry.IRelative<K>, parent: ICursor,
  ): IAutoMovieCompilerFinding<K> {
    const { via, causes, ...relative } = input;
    let cursor: ICursor = parent;
    for (const hop of via ??
      [])
      cursor =
      advance(forest, cursor, hop.segments, selection, hop.iteration);
    const at: ICursor = advance(forest, cursor, input.segments, selection);
    return {
      ...relative,
      path: renderPath(at.segments),
      segments: at.segments,
      sources: at.sources,
      iterations: at.iterations,
      value: input.value === null && input.segments.length && at.data !== undefined
        ? at.data
        : input.value,
      ...(causes && { causes: causes.map((cause) => locate(cause, cursor)).sort(orderFindings) }),
    };
  }
  function publish(
    items: readonly IAutoMovieCompilerRegistry.IRelative<Kind>[],
  ): IAutoMovieCompilerFinding<Kind>[] {
    return structuredClone(
      items.map((item) => locate(item, origin)).sort(orderFindings),
    );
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
