# Conventions

These rules cover `packages/` and all public SDKs, including moved or renamed code.

## Names

Prefix public top-level names with `AutoMovie` and the singular PascalCase package name, such as `AutoMovieMotion` for `motions`, unless its `AGENTS.md` specifies another prefix. Prefix interfaces, other public object contracts and object unions with `I`. Keep string-literal union names plain.

## Layout

- Follow dependency order from `@automovie/interface` through `@automovie/geometry`, `@automovie/physics`, `@automovie/kinematics` and `@automovie/film`. `@automovie/compiler` assembles them. None of these five packages may import `@automovie/human` or `@automovie/compiler`.
- In `@automovie/motions`, `@automovie/archetypes` and `@automovie/environments`, import only `@automovie/interface`.
- Never name `@automovie/archetypes` in `@automovie/environments` or vice versa, even in types, tests, examples or manifests.
- Import other workspace packages only at public entry points, never via `src/internal/` or subpaths. Promote helpers needed by higher layers to the lower package's public API.
- Export all SDK operations and their types at the package entry point. Group public declarations by topic under `src/` and operations in classes or namespaces, one block per owner.
- Keep one exported declaration per non-test file. A public operation only delegates to package-private functions, which hold all its logic.
- Write package-private code as plain functions, constants and types in `src/internal/`, one declaration per file. Never group them in namespaces, classes or exported objects. Organize by shared algorithms and data without mirroring the public tree.
- Route re-exports between folders through their `index.ts` files.

## Declarations

- Annotate variable, parameter and return types. A curried arrow may infer its function type.
- Declare named functions with `function` and write each signature once.
- Name object types. Give each object variant in a union a named interface with a literal discriminant, in its own file for a public union.
- Discriminate success and failure by a `success` boolean and other unions by `type`. Also tag variants sharing a `success` value with `type`.
- Refer to an exported type by its own declaration, and write a string-literal union plainly, never derived from a tuple.
- Place default parameters last.
- Merge duplicate imports from one module.
- Parenthesize a non-null assertion before `===` or `==`.

## Results and errors

- Return findings with the result. Draw even imperfect results with their findings.
- Report missed targets or limits with measured errors.
- Withhold a result only when none exists, such as for missing input, or when the author requires strictness.
- Expose missing design choices as authored parameters.
- Propagate upstream errors and warnings whenever an operation composes or caches another.
- Report refused or damaged stored entries even when rebuilding them.

Return [IAutoMovieResult](../../../packages/interface/src/errors/IAutoMovieResult.ts) unless the contract requires a structure it cannot express. Reserve `null` for absent values and exceptions for unrecoverable structural failures. Put shared results and errors in `packages/interface/src/errors/` and operation-specific payload types in the operation's namespace.

### Static errors

Report all independent static errors at each offending input's source in documented deterministic order. Skip only checks with failed prerequisites. Never run a live operation for more static findings.

## Comments

Follow the [writing rules](../prompting/documentation.md) in public and private declarations alike.

Open with one short line. After a blank line, detail only what the name, type and signature leave unsaid, such as units, frames, clocks, the derivation of a constant or tolerance, effects and failures. Distinguish measurements, fitted values and conventions.

Express each field constraint exactly with a typia JSDoc tag such as `@minItems`, `@pattern` or `@exclusiveMinimum`. Derive bounds only from the contract, never types, examples, defaults or measurements.

Record a decided exclusion, with its reopening condition, in the JSDoc of the closest type or the package's `AGENTS.md`.
