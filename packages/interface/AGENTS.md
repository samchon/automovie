# Interface

`@automovie/interface` owns the authoring AST and shared TypeScript contracts. Keep implementation and frontend types with their consumers, and typia schema metadata in `human`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Extend contracts

Keep all source type-only and all imports within `src/`. Extend the existing owner namespace. Put contracts in `src/<topic>/IAutoMovie<Name>.ts` and named tags in `AutoMovie<Name>.ts`. Use `export type *` in every barrel.

Extend closed unions through additive axes. Use a literal `type` for new discriminants and preserve existing `kind` tags. State each field's units, frame and limits in JSDoc. [Authorable capability](../../.agents/skills/project/SKILL.md#authorable-capability) · [Declarations](../../.agents/skills/development/convention.md#declarations).

## Verify

Run `pnpm --filter @automovie/interface evidence` after adding a contract. It selects documentation and type checklists. Verify changed contracts with the shared type-check watch and relevant consumer tests. [Evidence](../../.agents/skills/contracts/SKILL.md) · [Validation](../../.agents/skills/development/validation.md).
