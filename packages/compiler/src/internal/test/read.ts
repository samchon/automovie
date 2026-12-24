import type { IAutoMovieCompilerFinding, IAutoMovieCompilerQueryContext, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IDatabase } from "../records/IDatabase";

export function read<Value>(
  db: Pick<IDatabase, "bind">,
  operation: (context: IAutoMovieCompilerQueryContext) => Value,
): Value {
  const result: IAutoMovieResult<Value, IAutoMovieCompilerFinding, null> =
    db.bind("", [])<Value, never>({}, (context) => ({ success: true, value: operation(context) }));
  assert.ok(result.success);
  return result.value;
}
