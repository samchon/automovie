# Interface

Keep `src/` type-only. Put typia schema metadata in `human`, and implementation and frontend types with their consumers.

Prefix contracts with `IAutoMovie` and named tags with `AutoMovie`, without the package name. Keep existing `kind` discriminants; give new ones a literal `type`.

Verify a contract with `pnpm --filter @automovie/interface evidence`, the type-check watch and its consumers' tests.

[Authorable capability](../../.agents/skills/project/SKILL.md#authorable-capability) · [Declarations](../../.agents/skills/development/convention.md#declarations) · [Evidence](../../.agents/skills/contracts/SKILL.md) · [Validation](../../.agents/skills/development/validation.md)
