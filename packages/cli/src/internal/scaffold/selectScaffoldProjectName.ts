import * as path from "node:path";
import type { IAutoMovieCliProjectNameSelection } from "../../scaffold/IAutoMovieCliProjectNameSelection";
import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";

/** Choose an explicit or derived name when no prompt is needed. */
export function selectScaffoldProjectName(
  props: IAutoMovieCliProjectNameSelection,
): string | undefined {
  if (props.name !== undefined) return props.name;
  const target: string = path.resolve(props.cwd, props.directory);
  if (target === path.resolve(props.cwd)) return undefined;
  return AutoMovieCliScaffold.deriveProjectName(target);
}
