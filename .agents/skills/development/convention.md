# Conventions

The [design and implementation](#design-and-implementation), [legacy forms](#legacy-forms), [inputs](#inputs), [TypeScript configuration](#typescript-configuration) and [tooling](#tooling) rules apply to the whole repository. The other conventions apply to `packages/` and every public SDK. Moved, split and renamed code meets them too: remove each construct they forbid in the same change.

## Package runtime

Keep direct WebAssembly dependencies out of package runtimes. Transitive dependencies and development tools may use WebAssembly.

## Names

Prefix top-level public names with `AutoMovie` and the owning package's name as a singular PascalCase noun, such as `AutoMovieMotion` for `motions` and `AutoMovieArchetype` for `archetypes`, unless the package's `AGENTS.md` sets another prefix.

Use camelCase for methods and utility functions, and PascalCase for React components. Prefix interfaces and other public object contracts with `I`. Prefix a union whose members are all object types with `I` too; a string-literal union keeps its plain name.

## Layout

- Group public declarations by topic under `src/`. Topics may contain subfolders.
- Put package-private code and types in `packages/*/src/internal/`.
- Route re-exports between folders through their `index.ts` files.

Group public SDK operations in classes or namespaces, with one namespace block per owner. Put related methods and types directly on their owner or in a separate named owner.

A public operation only delegates to package-private functions, which hold all its logic. Declare package-private code as plain functions, constants and types, one declaration per file. Group them in no namespace, class or exported object, such as a `*Data` object of helpers and tables. Organize `src/internal/` by the algorithms and data its functions share, never as a copy of the public tree.

## Design and implementation

Trace each option to a supported use. Represent valid states explicitly and establish remaining invariants at the input boundary. Keep fixture choices and test instrumentation outside public interfaces.

Compute each quantity at one owner and read it from there. Derive each value from its inputs by the owning law. Never hardcode a result or special-case a particular scene, asset or input.

Give each parameter a meaning, a unit and a range, or derive it from such parameters by a rule that holds for every body. A constant stays hardcoded after it is moved or renamed, and so does a table that reproduces one body. Never try one value after another in place of a method.

Never replace or wrap a global, a prototype or a method another module owns at run time. Change it at its owner.

Identify who releases resources after completion, failure, cancellation or transfer.

Keep a preallocated scratch buffer across calls only if no call reads a value another left in it and no reference to it escapes. Guard each use against re-entry, give a nested call its own buffer and release the guard in `finally`.

## Declarations

- Annotate variable, parameter and return types.
- Declare named functions with `function` and write each signature once.

A curried arrow may infer its function type; annotate its parameters and final return type.

Name object types. Give each object variant in a union a named interface with a literal discriminant, and use `type` for a new tag. Discriminate a success or failure result by a `success` boolean. When several variants share one `success` value, also tag each of them with `type`.

Put each public union variant in its own file and export it from its topic. Refer to exported types by their owning declaration.

Write a string-literal union plainly, never derived from a tuple.

## Legacy forms

Keep no legacy, deprecated or compatibility form. Replace an old form and migrate its readers in the same change. A form whose readers this repository cannot migrate, such as a production's external data and the public API it calls, is not a legacy form.

After removing callers, delete the files they leave unused in the same change, with `pnpm unused <package...> --apply` for packages.

## Inputs

Trust SDK callers' declared types and shapes. Never repeat shape checks in declarations, consumers or internal calls. Narrow unions and select integer-specific calculations when the algorithm distinguishes integers. Decode external bytes, text and numbers by their grammar.

Check only the domain conditions that the algorithm needs and the types cannot express, as soon as the required data exists. Accept an infinite input as a limit value and preserve documented sentinels, such as infinite search bounds.

- Establish required numerical bounds once at the owning operation by derivation, including rounding.
- Never test an input for `NaN` or finiteness, at an external boundary included. Use no `Number.isFinite`, `isFinite`, `Number.isNaN` or `isNaN`, and no negated range test such as `!(x > 0)`.
- Write each acceptance as a plain test that must hold, such as `error <= limit`, so an overflowed result fails it.
- Where the operation's own arithmetic can overflow, test the result with `x === Infinity`, `Math.abs(x) === Infinity` or `overflowsBinary64`, with a one-line comment that it detects the operation's own overflow. Test each operation before opposite infinities can meet.
- Test a converted component for the conversion's own overflow before publishing it, such as a glTF `FLOAT` value that rounds to `Infinity`. Include rounding in the error budget.
- Write an infinite value to JSON only through the format's documented encoding, since JSON has no infinity.

## Algorithms

Follow [compiler ownership](../project/SKILL.md#compiler-ownership). Search for an existing operation before writing a helper. Choose its method under [optimization](../optimization/SKILL.md).

Use the owning compiler service's documented tolerance and iteration budget. Preserve units and error bounds when moving a numerical operation.

Copy source only under a license that permits it. Keep its [reference](#references) and required notice beside the port.

## Public SDK

Design the smallest typed surface for the domain.

Export every SDK operation and its types from its package's entry point. Declare the interface before implementing it.

Use [IAutoMovieResult](../../../packages/interface/src/errors/IAutoMovieResult.ts) directly for recoverable findings unless the contract requires a structure it cannot express. Narrow by `success`. Specify the third type argument only when a failure's value has another type than the success value. Preserve usable partial values and return `null` when none exists.

Report all independent static errors in a documented, deterministic order. Identify the offending input at its source. Skip checks whose prerequisites failed and continue checking unrelated inputs. Preserve the order of live observations and effects. Never invoke a live operation just to collect more static findings.

Keep operation-specific payload types in the operation's namespace. Put shared SDK result and error declarations in `packages/interface/src/errors/`. Keep `IAutoMovieError` as the union of concrete error types and export shared error metadata as standalone types. Reserve exceptions for unrecoverable structural failures.

## Comments

Follow the [writing rules](../prompting/documentation.md). Use typia JSDoc tags for each field constraint they can express exactly. Check the tag's meaning against the installed version.

| Constraint | Tags |
| --- | --- |
| Numeric representation or step | `@type`, `@multipleOf` |
| String length in Unicode code points | `@length`, `@minLength`, `@maxLength` |
| String syntax | `@format` or `@pattern` |
| Array size or uniqueness | `@items`, `@minItems`, `@maxItems`, `@uniqueItems` |

Use `@type uint32` only for an unsigned 32-bit integer. Enforce the [domain conditions](#inputs) in the operation that owns them.

Open with one short line. After a blank line, detail only what the name, type and signature leave unsaid.

Explain the derivation and limits of non-obvious calculations, including units, frames, clocks, constants and tolerances. Distinguish measurements, fitted values and conventions. Document effects, defaults and failures that change how callers use the operation.

Private declarations take the same form.

### References

Write every citation of an outside source, such as an open-source implementation, paper, standard or measured dataset, as a `@reference` tag with one source per tag. Never cite a source in a comment's prose or with `@see`.

Put the tag on the declaration in `src/internal/` that implements the cited method or holds the cited value, so both change together. Write it there even when the declaration needs no other comment. In a test or an executable, put it on the declaration that holds the cited value.

Never put the tag on a declaration that `src/index.ts` exports, on a member of one or on a caller. When an exported declaration holds the cited logic or value itself, move that code to `src/internal/` with its tag. When another package implements the cited behavior, put the tag there. Document on the exported declaration only the behavior its caller relies on.

Identify the source as [evidence](../project/SKILL.md#evidence) requires, then state what the declaration takes from it and where it departs from it. Open the source before writing or moving its tag. Delete a citation that no code follows.

### Numeric bounds in JSDoc

After a blank line in the field's JSDoc, put each fixed numeric bound on its own line. Use `@minimum` and `@maximum` for inclusive endpoints or `@exclusiveMinimum` and `@exclusiveMaximum` for exclusive ones. Follow each tag with its value. Omit unbounded endpoints.

Keep units, finiteness, sentinel meanings and relationships between fields in prose. Omit duplicate interval notation. Verify each endpoint against the contract and its consumers. A type, example, default or measured range alone establishes no bound.

## TypeScript configuration

Set `"types": ["*"]` in every tsconfig. The scaffold's production and workspace configs add `vite/client`. `website/` is exempt and keeps its own TypeScript version.

## Tooling

Use only the editor, git, search tools, TypeScript and repository scripts for repository work. Run shell commands only in PowerShell. Keep repository scripts in TypeScript, including bulk edits. Ephemeral in-memory Node or TypeScript harnesses may run for profiling, judging a change on HEAD, bisecting and CI artifact comparison. Feed each through standard input and write no file.

The only native script exceptions are [inspect_blender.py](../../../test/src/e2e/export/inspect_blender.py) and [inspect_godot.gd](../../../test/src/e2e/export/inspect_godot.gd). Use the importer's own API only where TypeScript cannot observe the imported state directly. Limit each probe to loading the test asset, exercising it in memory and reporting JSON observations on standard output. The [TypeScript scenario](../../../test/src/e2e/export/test_e2e_export_native.ts) owns fixtures, direct invocation without a shell, comparisons, assertions and cleanup.
