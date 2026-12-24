# Human

`@automovie/human` owns the parametric human figure, its skeleton, skin and binding, garment-wearer queries and typia schemas. Garment cuts belong to `@automovie/archetypes` and drawing to `@automovie/render`. Likeness from photographs, strand physics and photographed skin texture are out of scope.

| Task | Skill |
| --- | --- |
| Parameterize a formula, measure, shape, rig or colour the body, or prepare and store its skin | [Construction](.agents/skills/construction/SKILL.md) |
| Research a formula or record its basis | [Research](.agents/skills/research/SKILL.md) |
| Test, capture or profile the figure, or accept a change | [Verification](.agents/skills/verification/SKILL.md) |

- Use one resolved body, skeleton and joint table for the polygon man, realistic skin, motion and garment fitting.
- Solve a fit, infer a joint centre or select a contact only in a registered query with every input explicit.
- Draw every person, skin and pose as near to the request as possible and name each miss. Refuse only a damaged archive or a request that describes no person.
- When the compiler lacks a calculation, add it there in general form or report it to its owner. Never make it here.
- In shipped source, import only `@automovie/geometry` and `@automovie/interface`, and no `node:` module or `three`. Of the packages that calculate, only `@automovie/film` imports this one. The engine receives a body as data.
- Read a prepared mesh through `viewPreparedMesh` or `readPreparedMeshBuffers`. Reading its arrays directly, such as `positions`, copies each into a `number[]`.
- Raise `PREPARED_SKIN_VERSION` with every change to skin preparation output or archive encoding.

The polygon man is the rigid figure of motion verification and diffusion hints. Correct its radii, lengths and frames from measurements. Only the user changes its primitives, segment count or style.
