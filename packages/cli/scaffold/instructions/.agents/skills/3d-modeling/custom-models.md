# Write a model

Write a model only when no installed variant supplies the geometry, controls or contact sites the production needs.

## What the source may hold

<!-- @reference Published @automovie/archetypes package guide and construction skill. -->

Read the model guide at `node_modules/@automovie/archetypes/AGENTS.md` in the production's resolved installation. Declare each family's dimensions, parts, connections, joints, materials, physical inputs and contact sites through the installed SDK. Leave the [shared operations](crafting/construction.md#shared-operations) to the compiler.

Write anything that takes a time, a phase, a speed or a clock as an [action](../motion/custom-actions.md).

## Order of work

<!-- @reference Published @automovie/archetypes package guide, Construction, Garments and Verification. -->

1. From the subject's record, list the dimensions, the required views and what the model must fit or bear.
2. From the actions that use it, list the contact sites, the moving parts and their travel.
3. Choose which parts to keep and at what detail under [Coarse forms](coarse-forms.md). For commissioned detail, choose each part's [representation](crafting/construction.md#representation).
4. Follow the guide's construction or garment instructions. Check each parameter's meaning, unit and frame against the required form.
5. Place the files under the [source layout](../development/source-layout.md#laws-interactions-and-consequences).
6. Vary a dimension or placement and verify the compiled form, fit, support and contacts in the intended environment.
7. [Test](../development/testing.md) the model. Then [inspect](inspection.md) it.

Request only the [results the production needs](../optimization/SKILL.md#request).

## Missing capability

<!-- @reference Published @automovie/archetypes package guide and declaration boundary. -->

Leave the installed package unchanged. The owner needs this case:

| Failure | Case to send |
| --- | --- |
| An installed variant fails on valid inputs | The smallest settings that fail |
| The public SDK cannot express the model | The smallest required form and the missing operation |
