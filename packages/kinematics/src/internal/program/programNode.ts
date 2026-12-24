import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerOwner,
  IAutoMovieMotionDefinition,
} from "@automovie/interface";

/** Exact scope for a selection. A reference also searches enclosing scopes. */
export function programNode(
  context: Context,
  id: string,
  scope: readonly IAutoMovieCompilerOwner[],
  lexical: boolean,
): Context.IData<IAutoMovieMotionDefinition> | null {
  for (let n: number = scope.length; n >= 0; n--) {
    const member: Context.IMember<IAutoMovieMotionDefinition> | undefined =
      context.member("program", id, scope.slice(0, n));
    if (member) return {
      type: "program", id,
      parameters: member.field("parameters")!.value,
      commands: member.field("commands")!.value,
      outputs: member.field("outputs")!.value,
    };
    if (!lexical) break;
  }
  return null;
}
