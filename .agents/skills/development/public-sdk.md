# Public SDK

Design the smallest typed surface for the domain.

Export every SDK operation and its types from its package's entry point. Declare the interface before implementing it.

Use [IAutoMovieResult](../../../packages/interface/src/errors/IAutoMovieResult.ts) directly for recoverable findings unless the contract requires a structure it cannot express. Narrow by `success`. Specify the third type argument only when a failure's value has another type than the success value. Preserve usable partial values and return `null` when none exists.

Report all independent static errors in a documented, deterministic order. Identify the offending input at its source. Skip checks whose prerequisites failed and continue checking unrelated inputs. Preserve the order of live observations and effects. Never invoke a live operation just to collect more static findings.

Keep operation-specific payload types in the operation's namespace. Put shared SDK result and error declarations in `packages/interface/src/errors/`. Keep `IAutoMovieError` as the union of concrete error types and export shared error metadata as standalone types. Reserve exceptions for unrecoverable structural failures.
