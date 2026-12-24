# Human

`@automovie/human` owns AutoMovie's parametric human figure, shared anatomical skeleton, skin binding, garment-wearer queries, anatomical services and typia schemas. Keep shared contracts in `@automovie/interface`, garment cut declarations in `@automovie/archetypes` and drawing in `@automovie/render`. Follow the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

Build one person from measurements. Rigging, binding and contact projection never rewrite rest geometry. Automatic likeness from photographs, strand physics and photographed skin texture are out of scope. A production can commission them through supported external or crafted assets.

| Task | Skill |
| --- | --- |
| Parameterize formulas, resolve measurements, loft, join or cut body parts, build anatomy or appearance, or prepare and reuse skin | [Construction](.agents/skills/construction/SKILL.md) |
| Place joint frames, bind skin, correct deformation, project contacts or bind garment wearers | [Human rig](.agents/skills/construction/rig.md) |
| Record the basis and derivation of a formula, or classify its provenance | [Research](.agents/skills/research/SKILL.md) |
| Write universal unit tests, inspect skin or polygon captures or measure preparation cost | [Verification](.agents/skills/verification/SKILL.md) |
| Supervise or audit work in this package | [Supervision](.agents/skills/supervision/SKILL.md) |

## Compiler responsibilities

Accept authored parameters, survey priors, construction requests and dressing choices as data. Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership). Inferring a joint centre, solving a fit or selecting a contact belongs to the compiler.

Resolve the body once from the admitted measurements and prior. Use one skeleton and joint table for the polygon man, realistic skin, motion and garment fitting. Keep anatomical laws in services called by these queries. A binding or display adapter must never derive a second skeleton.

Never add a value or branch to the [rig](.agents/skills/construction/rig.md#joint-frames) for one motion. Verify the landmarks, frames, limits and contact surfaces that each model and movement reads. Correct an invalid assumption at its owner.

## Code

- Resolve every body dimension from [body parameters](.agents/skills/construction/SKILL.md#parameterization-and-formulas). Record a value's basis under [provenance](.agents/skills/research/SKILL.md#principled-formulas-and-provenance).
- Define anatomical nodes, frames and surface rules here. Give shared geometric operators independent unit tests in the package that owns them.
- Limit `src/index.ts` to topic barrels of public queries and their contracts. Keep `src/executable`, `src/internal/test` and `.agents` excluded from `package.json`'s `files`.
- Read a prepared mesh through `viewPreparedMesh` or `readPreparedMeshBuffers`. Reading `positions`, `normals`, `uvs`, `colors`, `reliefWeights` or `indices` directly copies the whole array into a `number[]` and drops its typed buffer.
- Raise `PREPARED_SKIN_VERSION` with every change to skin preparation output or archive encoding.

## Polygon man

The polygon man is the rigid figure that motion verification and diffusion hints use. Correct its measured radii, lengths and frames, keeping its primitives, segment count and style. Refer any change to that representation to the user. Verify it apart from the realistic skin.

## Verify

Run affected unit suites, and the motion suites that [automated tests](.agents/skills/verification/SKILL.md#automated-tests) names, under the [local run rules](../../.agents/skills/development/testing/SKILL.md#local-runs). Verify prepared-skin, archive and digest coverage in [CI](../../.agents/skills/development/testing/SKILL.md#ci). Follow [testing](../../.agents/skills/development/testing/SKILL.md).

The `capture`, `capture:polygon`, `inspect` and `inspect:polygon` scripts skip the type check, so check a changed tool under [type checking](../../.agents/skills/development/testing/SKILL.md#type-checking) before trusting its output.
