# Interface package

`@automovie/interface` owns the pure TypeScript contracts of AutoMovie: the authoring AST and the inputs, results and callbacks that `engine`, `human`, `motions`, `recovery`, `ingest` and `render` expose. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Boundaries

| Not here | Owner |
| --- | --- |
| Any runtime value, function or class | The package that computes it |
| Frontend contracts, such as React props | `viewer` |
| Types that need an implementation dependency | Their package |
| Schema metadata for typia | `human` (`*Schema` types) |

## Adding a contract

1. Search `src/` for the owner contract before adding a name.
2. Put a contract in `src/<topic>/I<Name>.ts`, a tag in `AutoMovie<Name>.ts`.
3. Re-export it from `src/<topic>/index.ts` with `export type *`.
4. Write its Evidence document under `predicate/<topic>/`.

Add props or variants for an existing owner inside its existing `I<Owner>` namespace block, never in a second block or file. Use closed unions and extend them by additive axes, as [authorable capability](../../.agents/skills/project/SKILL.md#authorable-capability) requires.

## Invariants

- The package is type-only: no `const`, `function`, `class` or `enum`.
- It has no runtime or workspace dependency and imports nothing outside `src/`.
- Every barrel uses `export type *`.
- Names omit the package word: `IAutoMovie<Name>` and `AutoMovie<Name>`.
- A new union tag is a literal `type`; existing `kind` tags stay as they are.

[Conventions](../../.agents/skills/development/convention.md#declarations) own the naming and union rules. Each field's JSDoc states its unit, frame and limits, because consumers read it as the specification.

## Checks

`evidence.config.ts` selects only the type and documentation checklists, so run `pnpm --filter @automovie/interface evidence` after adding a contract. The package has no tests of its own; its contracts are type-checked through the test program's watch under [validation](../../.agents/skills/development/validation.md) and exercised by the consumers' tests.
