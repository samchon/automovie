# Human

`@automovie/human` owns AutoMovie's parametric human figure, shared anatomical skeleton, skin binding, garment-wearer queries, anatomical services and typia schemas. Keep shared contracts in `@automovie/interface`, garment cut declarations in `@automovie/archetypes` and drawing in `@automovie/render`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

Build one person from measurements through four separated concerns: one shared anatomical skeleton across the polygon figure, realistic skin, motion and garment fitting; parametric section construction grounded in anatomical landmarks, conic lofts and formula maturity; separate rigging, weight rounding, corrective deformation, contact projection and garment-follow binding that never rewrite rest geometry; and visual craft judged firsthand across clay, curve-overlay, close-up and beauty captures.

| Task | Skill |
| --- | --- |
| Parameterize formulas, resolve measurements, loft sections, build anatomy or appearance, or prepare and reuse skin | [Construction](.agents/skills/construction/SKILL.md) |
| Place joint frames, bind skin, correct deformation, project contacts or bind garment wearers | [Human rig](.agents/skills/construction/rig.md) |
| Ground formulas in evidence, classify provenance or audit formula maturity | [Research](.agents/skills/research/SKILL.md) |
| Write universal unit tests, inspect skin or polygon captures or measure preparation cost | [Verification](.agents/skills/verification/SKILL.md) |
| Supervise or audit work in this package | [Supervision](.agents/skills/supervision/SKILL.md) |

## Compiler responsibilities

Accept authored parameters, survey priors, construction requests and dressing choices as data. Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership). An author may express a design offset as half a declared width. Inferring a joint centre, solving a fit or selecting a contact belongs to the compiler, even when the formula is short.

Resolve the body once from the admitted measurements and prior. Use one skeleton and joint table for the polygon figure, realistic skin, motion and garment fitting. Keep anatomical laws in services called by these queries. A binding or display adapter must never derive a second skeleton.

Check the intent of each model and movement that reads Human data. Verify the landmarks, frames, limits and contact surfaces it needs. Correct an invalid assumption at its owner before reconnecting the SDK.

## Code

- Keep specimen data in [presets](.agents/skills/construction/SKILL.md#parameterization-and-formulas). Check [formula maturity](.agents/skills/research/SKILL.md#formula-maturity) before generalizing a value from the [rule inventory](docs/techniques/f1-rules.md).
- Keep restricted exemplar data local and out of commits.
- Define anatomical nodes, frames and surface rules here. Give shared geometric operators independent unit tests in the package that owns them.
- Limit `src/index.ts` to the public Human and garment query surface, generation, lofting, schema, skeleton and typings. Keep `src/executable`, `src/internal/test` and `.agents` excluded from `package.json`'s `files`.
- Use the shared deterministic power operation (`AutoMovieGeometryMath.pow` in `@automovie/geometry`) instead of `Math.pow`, `**=` or non-square floating-point `**` (`lint.config.ts` enforces `deterministicPow`).
- Read a prepared mesh through `viewPreparedMesh` or `readPreparedMeshBuffers`. Reading `positions`, `normals`, `uvs`, `colors`, `reliefWeights` or `indices` directly copies the whole array into a `number[]` and drops its typed buffer.
- Bump `PREPARED_SKIN_VERSION` and update the archive digest in `encodeHumanSkin.test.ts` whenever skin preparation output or archive encoding changes. [Reusing a prepared skin](docs/inspection.md#reusing-a-prepared-skin)

## Polygon man

The polygon man is the rigid figure that motion verification and diffusion hints use. Correct its measured radii, lengths and frames, keeping its primitives, segment count and style. Refer any change to that representation to the user. Verify it apart from the continuous skin.

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/human test <path>` from the root. Verify body and skeleton changes in the affected motion compiler and declaration suites. Use the CI `e2e` host job for prepared-skin, archive and digest coverage. Inspect realistic skin with `pnpm inspect` or `pnpm capture` (`src/executable/subjects.ts`) and the polygon figure with `pnpm inspect:polygon` or `pnpm capture:polygon` (`src/executable/polygonSubjects.ts`). Follow [specimen isolation and verification](.agents/skills/verification/SKILL.md#automated-tests), [inspection commands](docs/inspection.md#commands) and [testing](../../.agents/skills/development/testing/SKILL.md).
