# Conventions

## Names

Prefix top-level public names with `AutoMovie` and the owning package's name as a singular PascalCase noun, such as `AutoMovieMotion` for `motions`, unless the package's `AGENTS.md` sets another prefix.

Prefix interfaces, other public object contracts and unions of object types with `I`. A string-literal union keeps its plain name.

## Layout

- Group public declarations by topic under `src/`, and export every SDK operation and its types from the package's entry point.
- Group public operations in classes or namespaces, with one namespace block per owner. Put related methods and types directly on their owner or in a separate named owner.
- A public operation only delegates to package-private functions, which hold all its logic.
- Put package-private code in `packages/*/src/internal/` as plain functions, constants and types, one declaration per file. Group them in no namespace, class or exported object, such as a `*Data` object of helpers and tables.
- Organize `src/internal/` by the algorithms and data its functions share, never as a copy of the public tree.
- Route re-exports between folders through their `index.ts` files.

## Declarations

- Annotate variable, parameter and return types. A curried arrow may infer its function type; annotate its parameters and final return type.
- Declare named functions with `function` and write each signature once.
- Name object types. Give each object variant in a union a named interface with a literal discriminant, in its own file for a public union.
- Discriminate a success or failure result by a `success` boolean and any other union by `type`. When several variants share one `success` value, also tag each of them with `type`.
- Refer to exported types by their owning declaration.
- Write a string-literal union plainly, never derived from a tuple.

## Results and errors

A computation gives its result together with its findings, and an imperfect result is drawn with them. A missed target or limit is a finding with its measured error, never a reason to withhold the result. End without a result only where there is nothing to give, such as for a missing input or physical law, or where the author asked for strictness. Where a design choice is missing, expose it as an authored parameter.

Return [IAutoMovieResult](../../../packages/interface/src/errors/IAutoMovieResult.ts) unless the contract requires a structure it cannot express. Specify its third type argument only when a failure's value has another type than the success value. Return `null` only when no value exists. Reserve exceptions for unrecoverable structural failures.

Put shared result and error declarations in `packages/interface/src/errors/`, and an operation's own payload types in its namespace.

### Static errors

Report all independent static errors in a documented, deterministic order, each at the offending input's source. Skip only the checks whose prerequisites failed. Never invoke a live operation to collect more static findings.

## Comments

Follow the [writing rules](../prompting/documentation.md). Private declarations take the same form as public ones.

Open with one short line. After a blank line, detail only what the name, type and signature leave unsaid, such as units, frames, clocks, the derivation of a constant or tolerance, effects and failures. Distinguish measurements, fitted values and conventions.

Use typia JSDoc tags for each field constraint they can express exactly, such as `@minItems`, `@pattern` or `@exclusiveMinimum`. Put each fixed numeric bound on its own line as its tag followed by its value, never as interval notation in prose. A type, example, default or measured range alone establishes no bound.

## Package runtime

Keep direct WebAssembly dependencies out of package runtimes. Transitive dependencies and development tools may use WebAssembly.
