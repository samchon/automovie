import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDatabase } from "../records/IDatabase";

export function query<Value>(
  db: Pick<IDatabase, "register">,
  name: string,
  operation: (context: IAutoMovieCompilerQueryContext, input: string) => Value,
): (context: IAutoMovieCompilerQueryContext, id: string) => Value {
  const fetch: (context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<string>) =>
    IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<never>, null> =
    db.register<string, Value, never, "content">({
      name, keying: "content",
      execute(context, key) {
        return { success: true, value: operation(context, key.input) };
      },
    });
  return (context: IAutoMovieCompilerQueryContext, input: string): Value => {
    const result: ReturnType<typeof fetch> = fetch(context, { type: "content", input });
    if (!result.success) throw new Error("Unexpected refusal");
    return result.value;
  };
}
