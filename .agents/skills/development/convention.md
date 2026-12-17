# Conventions

These conventions apply to `packages/`, and every public SDK follows them without exception. Moved, split and renamed code meets them too: remove each construct they forbid in the same change.

## Package runtime

Keep direct WebAssembly dependencies out of package runtimes. Transitive dependencies and development tools may use WebAssembly.

## Names

Prefix top-level public names with `AutoMovie` and the owning package's name in PascalCase, unless the package's `AGENTS.md` sets another prefix.

Use camelCase for methods and utility functions, and PascalCase for React components. Prefix interfaces and other public object contracts with `I`. Prefix a union whose members are all object types with `I` too; a string-literal union keeps its plain name.

## Layout

- Group public declarations by topic under `src/`. Topics may contain subfolders.
- Put package-private code and types in `packages/*/src/internal/`.
- Route re-exports between folders through their `index.ts` files.

Group public SDK operations in classes or namespaces, with one namespace block per owner. Put related methods and types directly on their owner or in a separate named owner.

A public operation only delegates to package-private functions, which hold all its logic. Declare package-private code as plain functions, constants and types, one declaration per file. Group them in no namespace, class or exported object, such as a `*Data` object of helpers and tables. Organize `src/internal/` by the algorithms and data its functions share, never as a copy of the public tree.

## Design and implementation

Trace each option to a supported use. Represent valid states explicitly and establish remaining invariants at the input boundary. Keep fixture choices and test instrumentation outside public interfaces.

Explain the derivation and limits of non-obvious calculations, including units, frames, clocks, constants and tolerances. Distinguish measurements, fitted values and conventions. Document effects, defaults and failures that change how callers use the operation.

Prepare shared inputs once and keep them in the returned reader. Avoid hidden caches. Bound retained data and identify who releases resources after completion, failure, cancellation or transfer. Compare costs under the same conditions before claiming a speedup.

Keep a preallocated scratch buffer across calls only if no call reads a value another left in it and no reference to it escapes. Guard each use against re-entry, give a nested call its own buffer and release the guard in `finally`.

## Declarations

- Annotate variable, parameter and return types.
- Declare named functions with `function` and write each signature once.

A curried arrow may infer its function type; annotate its parameters and final return type.

Name object types. Give each object variant in a union a named interface with a literal discriminant, and use `type` for a new tag. Discriminate a success or failure result by a `success` boolean. When several variants share one `success` value, also tag each of them with `type`.

Put each public union variant in its own file and export it from its topic. Refer to exported types by their owning declaration.

Write a string-literal union plainly, never derived from a tuple.

## Legacy forms

Keep no legacy, deprecated or compatibility form, since AutoMovie has never been released. Replace an old form and migrate its readers in the same change.

## Inputs

Trust SDK callers' declared types and shapes. Narrow unions and select integer-specific calculations when the algorithm distinguishes integers. Decode external bytes and text by their grammar.

Enforce domain conditions that types leave open on inputs, decoded values and computed results as soon as the required data exists. Preserve documented sentinels such as infinite search bounds.

- Require proof that each value satisfies its bounds. For finite coordinates, intervals or error limits, use `Number.isFinite` or a range that excludes infinities and `NaN`. Rejecting only `error > limit` admits `NaN`.
- Check converted components for overflow before publishing, including glTF `FLOAT` values. Include rounding in the error budget.
- Reject non-finite JSON numbers or use the documented encoding. Use `Number.isNaN` when the encoding distinguishes `NaN` from infinities.

## Algorithms

Each algorithm has one owner, so search for it before writing a helper.

Before designing or optimizing an algorithm, read open-source implementations of the same primitive down to their solver and core architecture, together with their tests.

Port each numerical, geometric, physical or motion algorithm from its paper or from MIT, BSD, Apache-2.0, zlib or ISC source, including required precomputed tables. Replace custom solver code with a convention-compliant port of a permissive open-source reference when that reference covers the primitive's domain within `AutoMovieCoreFilmTolerance`. Prefer closed-form geometry over iterative solves, and adapt open-source solver scope, stopping precision and iteration budgets to `AutoMovieCoreFilmTolerance` rather than porting industrial robotics solvers wholesale. Use open-source numerical approximations, preparation-stage precomputed matrices and lookup tables, linear or quadratic programming and smooth interpolation whenever they preserve visual and physical quality within `AutoMovieCoreFilmTolerance`. Invent no solver or heuristic. Copy no source under any other license, and keep the upstream citation and required attribution beside the port.

## Public SDK

Model a new SDK operation on an open-source API when one solves the same problem. Where none exists, design the smallest typed surface for the domain.

Export every SDK operation and its types from its package's entry point. Land the interface before the implementation, so callers can compose against it first.

Use [IAutoMovieResult](../../../packages/interface/src/errors/IAutoMovieResult.ts) directly for recoverable findings unless the contract requires a structure it cannot express. Narrow by `success`. Specify the third type argument only for a distinct fallback. Preserve usable partial values and return `null` when none exists.

Report all independent static errors in a documented, deterministic order. Identify the offending input at its source. Skip checks whose prerequisites failed and continue checking unrelated inputs. Preserve the order of live observations and effects. Never invoke a live operation just to collect more static findings.

Keep operation-specific payload types in the operation's namespace. Put shared SDK result and error declarations in `packages/interface/src/errors/`. Keep `IAutoMovieError` as the union of concrete error types and export shared error metadata as standalone types. Reserve exceptions for unrecoverable structural failures.

## Comments

Follow the [writing rules](../prompting/documentation.md), including [numeric bounds](../prompting/documentation.md#numeric-bounds-in-jsdoc). Use typia JSDoc tags for each field constraint they can express exactly. Check the tag's meaning against the installed version.

| Constraint | Tags |
| --- | --- |
| Numeric representation or step | `@type`, `@multipleOf` |
| String length in Unicode code points | `@length`, `@minLength`, `@maxLength` |
| String syntax | `@format` or `@pattern` |
| Array size or uniqueness | `@items`, `@minItems`, `@maxItems`, `@uniqueItems` |

Use `@type uint32` only for an unsigned 32-bit integer. A nonnegative count alone establishes no upper limit. Enforce the [domain conditions](#inputs) in the operation that owns them.

Open with one short line. After a blank line, detail only what the name, type and signature leave unsaid.

Private declarations take the same form.

## Tooling

Use only the editor, git, search tools, TypeScript and repository scripts for repository work. Run shell commands only in PowerShell. Keep repository scripts in TypeScript, including bulk edits. Ephemeral in-memory Node or TypeScript diagnostics may be run for profiling and CI artifact comparison without writing files to disk.

The only native script exceptions are [inspect_blender.py](../../../test/src/e2e/export/inspect_blender.py) and [inspect_godot.gd](../../../test/src/e2e/export/inspect_godot.gd). Use the importer's own API only where TypeScript cannot observe the imported state directly. Limit each probe to loading the test asset, exercising it in memory and reporting JSON observations on standard output. The [TypeScript scenario](../../../test/src/e2e/export/test_e2e_export_native.ts) owns fixtures, direct invocation without a shell, comparisons, assertions and cleanup.
