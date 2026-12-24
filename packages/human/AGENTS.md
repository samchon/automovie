# Human

`@automovie/human` owns AutoMovie's parametric human figure, shared anatomical skeleton, skin binding, garment-wearer queries, anatomical services and typia schemas. Garment cut declarations belong to `@automovie/archetypes` and drawing to `@automovie/render`.

Build one person from measurements. Rigging, binding and contact projection never rewrite rest geometry. Automatic likeness from photographs, strand physics and photographed skin texture are out of scope. A production can commission them through supported external or crafted assets.

| Task | Skill |
| --- | --- |
| Parameterize formulas, resolve measurements, loft, join or cut body parts, build anatomy or appearance, or prepare and reuse skin | [Construction](.agents/skills/construction/SKILL.md) |
| Place joint frames, bind skin, correct deformation, project contacts or bind garment wearers | [Human rig](.agents/skills/construction/rig.md) |
| Record the basis and derivation of a formula, or classify its provenance | [Research](.agents/skills/research/SKILL.md) |
| Write universal unit tests, inspect skin or polygon captures or measure preparation cost | [Verification](.agents/skills/verification/SKILL.md) |
| Supervise, audit or accept work in this package | [Accept a change](.agents/skills/verification/SKILL.md#accept-a-change) |

## Compiler responsibilities

Infer a joint centre, solve a fit or select a contact only in a registered query, with every input explicit. Presets, declarations and consumers hold inputs alone. In shipped source, import only `@automovie/geometry` and `@automovie/interface`, and no `node:` module or `three`. Only `@automovie/film` imports this package, because the engine receives a body as data. Never move, copy or work around here what the engine is to calculate. Add it there in general form or report it to its owner.

Resolve the body once from the admitted measurements and prior. Use one skeleton and joint table for the polygon man, realistic skin, motion and garment fitting. Keep anatomical laws in services called by these queries. A binding or display adapter must never derive a second skeleton.

Draw every person, skin and pose as near to the request as possible and name each miss. Refuse only a damaged archive or a person that nothing describes.

## Code

- Limit `src/index.ts` to topic barrels of public queries and their contracts.
- Read a prepared mesh through `viewPreparedMesh` or `readPreparedMeshBuffers`. Reading `positions`, `normals`, `uvs`, `colors`, `reliefWeights` or `indices` directly copies the whole array into a `number[]` and drops its typed buffer.
- Raise `PREPARED_SKIN_VERSION` with every change to skin preparation output or archive encoding.

## Polygon man

The polygon man is the rigid figure that motion verification and diffusion hints use. Correct its measured radii, lengths and frames, keeping its primitives, segment count and style. Refer any change to that representation to the user. Verify it apart from the realistic skin.

## Verify

Run affected unit suites, and the motion suites that [automated tests](.agents/skills/verification/SKILL.md#automated-tests) names, under the [local run rules](../../.agents/skills/development/testing/SKILL.md#local-runs). Verify prepared-skin, archive and digest coverage in [CI](../../.agents/skills/development/testing/SKILL.md#ci).

The `capture`, `capture:polygon`, `inspect` and `inspect:polygon` scripts skip the type check, so check a changed tool under [type checking](../../.agents/skills/development/testing/SKILL.md#type-checking) before trusting its output.
