# Conventions

Apply these conventions to `packages/` and all public SDKs, including moved or renamed code.

## Names

Prefix public top-level names with `AutoMovie` and the singular PascalCase package name unless the package instructions specify another prefix. Prefix interfaces, other public object contracts and object unions with `I`. Keep string-literal union names plain.

## Layout

- Follow dependency order from `@automovie/interface` through `@automovie/geometry`, `@automovie/physics`, `@automovie/kinematics` and `@automovie/film`. Assemble them in `@automovie/compiler`. Never import `@automovie/human` or `@automovie/compiler` in those five packages.
- In shipped code for `@automovie/motions`, `@automovie/archetypes` and `@automovie/environments`, import only `@automovie/interface`.
- Never name `@automovie/archetypes` in `@automovie/environments` or vice versa, even in types, tests, examples or manifests.
- Import workspace packages only through their public package roots or explicitly exported subpaths for their intended purpose. Never reach into another package's source tree. Promote helpers needed by higher layers to the lower package's public API.
- Export all SDK operations and their types at the package entry point. Group public declarations by topic under `src/` and operations in classes or namespaces, one block per owner.
- Keep one exported identity per non-test file outside `index.ts` barrels. Delegate all public operation logic to package-private functions.
- Write package-private code in `src/internal/` as plain functions, constants and types, one declaration per file, never grouped in namespaces, classes or exported objects. Use the declaration-layer directories a package requires, such as `src/internal/primitives/` and `src/internal/templates/`, and otherwise group by shared algorithms and data without mirroring the public tree.
- Route re-exports between folders through their `index.ts` files.

## Declarations

Keep Motions entirely declarative. Write authored poses, named cues, attachments and artistic targets. Never prescribe a physical law, insert balance or load requirements, or perform an algorithm in a motion, primitive, helper or callback. Leave phase and stride arithmetic, interpolation, frame transforms and inverse kinematics to general engine operations. Never dispatch an engine calculation by action name.

- Annotate variable, parameter and return types. Allow type inference for a curried arrow's function type.
- Declare named functions with `function` and write each signature once.
- Name object types. Give each object variant in a union a named interface with a literal discriminant, in its own file for a public union.
- Discriminate success and failure by a `success` boolean. Use `type` for all other variant tags, including distinctions within a single `success` branch, except for [existing Interface discriminants](../../../packages/interface/.agents/skills/types/ownership.md#public-declarations).
- Refer to an exported type by its own declaration, and write a string-literal union plainly, never derived from a tuple.
- Place default parameters last.
- Merge duplicate imports from one module.
- Parenthesize a non-null assertion before `===` or `==`.

## Results and errors

- Return findings with the result. Withhold a result only when none exists or when the caller requires strictness.
- Draw even imperfect results with their findings in views permitted by the [capture safeguards](../visual-debugging/capture.md#human-subjects). Continue computing and reporting results when omitting a view.
- Report missed targets or limits with measured errors.
- Expose missing design choices as authored parameters.
- Propagate upstream errors and warnings whenever an operation composes or caches another.
- Report refused or damaged stored entries even when rebuilding them.

Return [IAutoMovieResult](../../../packages/interface/src/errors/IAutoMovieResult.ts) unless the contract requires a structure it cannot express. Reserve `null` for absent values and exceptions for unrecoverable structural failures. Put shared results and errors in `packages/interface/src/errors/` and operation-specific payload types in the operation's namespace.

### Static errors

Report all independent static errors at each offending input's source in documented deterministic order. Skip only checks with failed prerequisites. Never run a live operation for more static findings.

## Comments

Follow the [writing rules](../prompting/documentation.md) in public and private declarations alike.

Open with one short line. After a blank line, detail only what the name, type and signature leave unsaid: units, frames, clocks, constant or tolerance derivations, effects and failures. Distinguish measurements, fitted values and conventions.

Express each field constraint exactly with a typia JSDoc tag. Derive bounds only from the contract, never types, examples, defaults or measurements.

Record a decided exclusion, with its reopening condition, in the JSDoc of the closest type or the package's `AGENTS.md`.
