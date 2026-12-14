# Human

`@automovie/human` owns the canonical skeleton, joint placements, contact profile, polygon display input, parameterized realistic skin generation and typia schemas. Shared geometry and construction operations belong to `core`, drawing to `render`, action laws to `motions` and contracts to `interface`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Code

- Keep realistic human generation logic free of F1-specific or other single-specimen constants. Write generation logic against injectable parameter structures; permit F1 values only as pure specimen parameter presets and provenance comments. [Parameterization and formulas](.agents/skills/construction/SKILL.md#parameterization-and-formulas)
- Formulate every generation equation on a coherent scientific, mathematical, anatomical or algorithmic basis so successor agents can refine and generalize it, even when a milestone validates on one experimental specimen first.
- Treat existing parameter-based formulas and specimen priors (`Own` and `ESTIMATE` entries) as immature, provisional starting points calibrated on one experimental specimen rather than population biomechanics, and record provenance and immaturity in code comments. [Formula maturity](.agents/skills/research/SKILL.md#formula-maturity) · [F1 rule inventory](docs/techniques/f1-rules.md)
- Finish the anatomical neutral and bind before evaluating dependent poses, and keep restricted exemplar data local and out of commits.
- Keep `src/index.ts` limited to `generation`, `lofting`, `schema`, `skeleton` and `typings`, and keep `src/capture`, `src/executable`, `src/internal/test` and `.agents` excluded from `package.json`'s `files`.
- Use `AutoMovieCoreMath.pow` instead of `Math.pow` or non-square `**` so prepared-skin digests match across Node and browser hosts (`lint.config.ts` enforces `deterministicPow`).
- Bump `PREPARED_SKIN_VERSION` and update the synthetic archive digest in `encodeHumanSkin.test.ts` whenever a change alters skin preparation output or its binary encoding. [Reusing a prepared skin](docs/inspection.md#reusing-a-prepared-skin)

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/human test <path>` from the root, and inspect realistic skin visuals with `pnpm inspect` or `pnpm capture` (`src/executable/subjects.ts`). Keep F1-specific constants, fixtures, presets, logic and references out of `test/` and every `packages/*/src/**/*.test.ts` suite; unit tests verify only universal geometric, mathematical or anatomical invariants, domain contracts and polygon-man checks. Verify canonical body or skeleton changes in affected `packages/motions/src` unit suites. [Verification](.agents/skills/verification/SKILL.md) · [Inspection commands](docs/inspection.md#commands) · [Selectors](docs/inspection.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)

## Polygon man

The polygon man is the rigid figure that motion verification and diffusion hints use. Correct its measured radii, lengths and frames, keeping its primitives, segment count and style. Refer any change to that representation to the user. Verify it apart from the continuous skin.

## Skills

Open the applicable skill under this package for the task.

| Skill | Use when |
| --- | --- |
| [construction](.agents/skills/construction/SKILL.md) | Parameterize inputs and formulas, or build body, joints or skin |
| [research](.agents/skills/research/SKILL.md) | Ground formulas in evidence, classify basis or audit maturity |
| [supervision](.agents/skills/supervision/SKILL.md) | Supervise or audit work in this package |
| [verification](.agents/skills/verification/SKILL.md) | Write universal unit tests or inspect realistic skin captures |
