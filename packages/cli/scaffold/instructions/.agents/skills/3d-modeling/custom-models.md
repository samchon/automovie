# Write a model

Write a model only when no installed variant supplies the geometry, controls or contact sites the production needs.

## What the source may hold

<!-- @reference Published @automovie/archetypes package guide, The compiler builds every model. AutoMovieArchetypeBuilder and AutoMovieArchetypeAssembly. -->

Every model goes through the model compiler and the shared bases. A family is one kind of object, animal or garment. It only declares its dimensions, parts, connections, joints, materials, mass and contact sites. The bases compute the model from them.

A model holds joints and never motion. Anything that takes a time, a phase, a speed or a clock is motion, so write it as an [action](../motion/custom-actions.md).

Before writing, open the model guide, `node_modules/@automovie/archetypes/AGENTS.md` in the production's resolved installation, and read its page "The compiler builds every model". It lists what production source must leave to the bases, such as a loft, a mass calculation, a fit, a check or a cache. It also gives the tests that find such a calculation, or motion, in a function or its helpers.

## Order of work

<!-- @reference Published @automovie/archetypes package guide, Construction, Garments and Verification. -->

1. From the subject's record, list the dimensions, the required views and what the model must fit or bear.
2. From the actions that use it, list the contact sites, the moving parts and their travel.
3. Choose which parts to keep and at what detail under [Coarse forms](coarse-forms.md). For commissioned detail, choose each part's [representation](crafting/construction.md#representation).
4. Write the declarations under the guide's "Write a family" for an object or an animal, or "Write a garment" for a garment.
5. Place the files under the [source layout](../development/source-layout.md#laws-interactions-and-consequences).
6. Check the declarations, the form and the fit under the guide's verification skill.
7. [Test](../development/testing.md) the model. Then [inspect](inspection.md) it.

Decide which results to request and when to prepare them under [Choose the work](../optimization/work.md).

## Missing capability

<!-- @reference Published @automovie/archetypes package guide, When a base lacks a capability. -->

Send the package owner the smallest case with its findings, and leave the installed package unchanged:

| Failure | Case to send |
| --- | --- |
| An installed variant fails on valid inputs | The smallest settings that fail |
| No declaration the public bases accept can state the model | The smallest declaration that fails |

Never compute the missing result in production source.
