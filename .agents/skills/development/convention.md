# Conventions

These rules apply to `packages/` and every public SDK, moved and renamed code included.

## Names

Prefix top-level public names with `AutoMovie` and the owning package's name as a singular PascalCase noun, such as `AutoMovieMotion` for `motions`, unless the package's `AGENTS.md` sets another prefix. Prefix interfaces, other public object contracts and unions of object types with `I`. A string-literal union keeps its plain name.

## Layout

- Respect the workspace dependency layers: `@automovie/interface`, then `@automovie/geometry`, then `@automovie/physics`, then `@automovie/kinematics`, then `@automovie/film`, with `@automovie/compiler` assembling them and `@automovie/motions` importing only `@automovie/interface`.
- Import another workspace package only from its public entry point, never from its `src/internal/` or subpaths. When a higher layer needs a helper from a lower package, promote that shared primitive to the lower package's public API.
- Export every SDK operation and its types from the package's entry point. Group public declarations by topic under `src/`, and operations in classes or namespaces with one block per owner.
- Keep one exported declaration per non-test file. A public operation only delegates to package-private functions, which hold all its logic.
- Put package-private code in `src/internal/` as plain functions, constants and types, one declaration per file and never grouped in a namespace, class or exported object. Organize the folder by the algorithms and data its functions share, never as a copy of the public tree.
- Route re-exports between folders through their `index.ts` files.

## Declarations

- Annotate variable, parameter and return types. A curried arrow may infer its function type.
- Declare named functions with `function` and write each signature once.
- Name object types. Give each object variant in a union a named interface with a literal discriminant, in its own file for a public union.
- Discriminate a success or failure result by a `success` boolean and any other union by `type`. When several variants share one `success` value, also tag each of them with `type`.
- Refer to an exported type by its own declaration, and write a string-literal union plainly, never derived from a tuple.
- Place default parameters last, merge duplicate imports from one module, and parenthesize a non-null assertion before `===` or `==`.

## Results and errors

A computation gives its result together with its findings, and an imperfect result is drawn with them. A missed target or limit is a finding with its measured error, never a reason to withhold the result. End without a result only where there is nothing to give, such as for a missing input, or where the author asked for strictness. Where a design choice is missing, expose it as an authored parameter.

Return [IAutoMovieResult](../../../packages/interface/src/errors/IAutoMovieResult.ts) unless the contract requires a structure it cannot express. Return `null` only when no value exists, and reserve exceptions for unrecoverable structural failures. Put shared result and error declarations in `packages/interface/src/errors/`, and an operation's own payload types in its namespace.

### Static errors

Report all independent static errors in a documented, deterministic order, each at the offending input's source. Skip only the checks whose prerequisites failed. Never invoke a live operation to collect more static findings.

## Comments

Follow the [writing rules](../prompting/documentation.md) in public and private declarations alike.

Open with one short line. After a blank line, detail only what the name, type and signature leave unsaid, such as units, frames, clocks, the derivation of a constant or tolerance, effects and failures. Distinguish measurements, fitted values and conventions.

State each field constraint in the typia JSDoc tag that expresses it exactly, such as `@minItems`, `@pattern` or `@exclusiveMinimum`. Take a bound only from the contract, never from a type, example, default or measured range.

Record a decided exclusion, with its reopening condition, in the JSDoc of the closest type or the package's `AGENTS.md`.
