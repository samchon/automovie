# Human

`@automovie/human` owns AutoMovie's parametric human figure, shared anatomical skeleton, skin binding, garment-wearer queries, anatomical services and typia schemas. Garment cut declarations belong to `@automovie/archetypes` and drawing to `@automovie/render`.

Automatic likeness from photographs, strand physics and photographed skin texture are out of scope. A production can commission them as external or crafted assets.

| Task | Skill |
| --- | --- |
| Parameterize a formula, measure, shape, rig or colour the body, or prepare and store its skin | [Construction](.agents/skills/construction/SKILL.md) |
| Research a formula or record its basis | [Research](.agents/skills/research/SKILL.md) |
| Test, capture or profile the figure, or accept a change | [Verification](.agents/skills/verification/SKILL.md) |

## Ownership

- Solve a fit, infer a joint centre or select a contact only in a registered query with every input explicit. Presets, declarations and consumers hold inputs alone.
- Use one resolved body, skeleton and joint table for the polygon man, realistic skin, motion and garment fitting. Rigging, binding and contact projection never rewrite rest geometry.
- Draw every person, skin and pose as near to the request as possible and name each miss. Refuse only a damaged archive or a request that describes no person.
- When the compiler lacks a calculation, add it there in general form or report it to its owner. Never make it here.
- In shipped source, import only `@automovie/geometry` and `@automovie/interface`, and no `node:` module or `three`. Of the packages that calculate, only `@automovie/film` imports this one. The engine receives a body as data.

## Code

- Read a prepared mesh through `viewPreparedMesh` or `readPreparedMeshBuffers`. Reading its arrays directly, such as `positions`, copies each into a `number[]`.
- Raise `PREPARED_SKIN_VERSION` with every change to skin preparation output or archive encoding.

## Polygon man

The polygon man is the rigid figure of motion verification and diffusion hints. Correct its radii, lengths and frames from measurements, and keep its primitives, segment count and style. Only the user decides a change of that representation.
