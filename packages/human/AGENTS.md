# Human

`@automovie/human` owns the canonical skeleton, joint placements, contact profile, polygon display input, parameterized realistic skin generation and typia schemas. Shared geometry and construction operations belong to `engine`, drawing to `render`, action laws to `motions` and contracts to `interface`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Code

Author anatomical nodes, frames and skin builders under the package-scoped [Human skill](.agents/skills/human/SKILL.md).

- Keep realistic human generation logic free of F1-specific or other single-specimen constants. Write generation logic against injectable parameter structures; permit F1 values only as pure specimen parameter presets and provenance comments. [Parameterization and formulas](.agents/skills/human/construction.md#parameterization-and-formulas)
- Formulate every generation equation on a coherent scientific, mathematical, anatomical or algorithmic basis so successor agents can refine and generalize it, even when a milestone validates on one experimental specimen first.
- Treat existing parameter-based formulas and specimen priors (`Own` and `ESTIMATE` entries) as immature, provisional starting points calibrated on one experimental specimen rather than population biomechanics, and record provenance and immaturity in code comments. [Formula maturity](.agents/skills/human/research.md#formula-maturity) · [F1 rule inventory](docs/techniques/f1-rules.md)
- Keep `src/index.ts` limited to `generation`, `lofting`, `schema`, `skeleton` and `typings`, and keep `src/capture`, `src/executable`, `src/internal/test` and `.agents` excluded from `package.json`'s `files`. [Body and surface architecture](.agents/skills/human/construction.md#body-and-surface-architecture)

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/human test <path>` from the root, and inspect realistic skin visuals with `pnpm inspect` or `pnpm capture` (`src/executable/subjects.ts`). Keep F1-specific constants, fixtures, presets, logic and references out of `test/` and every `packages/*/src/**/*.test.ts` suite; unit tests verify only universal geometric, mathematical or anatomical invariants, domain contracts and polygon-man checks. Verify canonical body or skeleton changes in affected `packages/motions/src` unit suites. [Verification](.agents/skills/human/verification.md) · [Inspection commands](docs/inspection.md#commands) · [Selectors](docs/inspection.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
