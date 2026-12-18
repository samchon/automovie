# Write a family

## Write the declarations

1. State what every variant must fit, bear or let turn.
2. Declare the [dimensions](dimensions.md) that decide it. Keep specimen measurements in presets. The declarations must work without any one preset.
3. Declare the parts each variant has.
4. Declare the [connections](assembly.md) between the parts.
5. Declare the joints at rest.
6. Declare the [contact sites](contacts.md).
7. Declare the materials and the mass properties.
8. [Compile the declarations](#compile-the-declarations).
9. Check that the family [exposes its work and holds no motion](../verification/declarations.md), then check its [form and fit](../verification/fit.md).

| Declaration | State | Leave to the bases |
| --- | --- | --- |
| Dimension | Its unit, range and source, or its formula from other dimensions | The drawn value and the solution of coupled dimensions |
| Part | Its shape and the dimensions that size it | The vertices, faces and normals |
| Connection | The two parts, the authored edge on each and their orientation | The mating features and the placement |
| Joint | Its axis in the rest frame, its limits, the parts it carries and any coupling to another joint | The model at given joint values |
| Contact site | Its kind, extent, carrier and allowed travel | Its frame on the posed model |
| Mass | The total mass, with each part's share or relative density | Each part's mass, the centre and the inertia |
| Material | The material of each surface, with any measured friction or restitution | The coefficients of a material pair |

Select a variant by its declarations, never by a function of its own.

## Find the base

| Work | Base |
| --- | --- |
| Draw or fix dimensions and record their source | [AutoMovieArchetypeDrawSession](../../../src/models/core/AutoMovieArchetypeDrawSession.ts) |
| Record parts, spans and contact sites and publish the model | [AutoMovieArchetypeBuilder](../../../src/models/core/AutoMovieArchetypeBuilder.ts) |
| Join finished models into one | [AutoMovieArchetypeAssembly](../../../src/models/core/AutoMovieArchetypeAssembly.ts) |
| Compute the model at given joint values | [AutoMovieArchetypeArticulation](../../../src/models/core/AutoMovieArchetypeArticulation.ts) |
| Compute mass, centre and inertia | [AutoMovieArchetypeMass](../../../src/models/core/AutoMovieArchetypeMass.ts) |
| Order results and share them | [compileArchetypePlan](../../../src/internal/model-assembly/compileArchetypePlan.ts) |
| Keep results across edits | [prepareArchetypeReader](../../../src/internal/model-assembly/prepareArchetypeReader.ts) |
| Loft, sweep, cut, join or mesh a shape | `@automovie/core` |

When no base does the work, [extend one](principle.md#when-a-base-lacks-a-capability).

## Compile the declarations

In this package:

1. Name each result a reader can request, such as the layout, the mass or one contact site.
2. Declare each result as an [operation](../compiler/plans.md#declare-a-result) of one plan.
3. Compile and bind the plan by the [layout rules](../compiler/plans.md#plan-a-layout).
4. Return the model or the unchanged findings of the bases.

In a production, declare the model through the builder and the assembly, which call the other bases.

## Place the files

In this package:

- Put the public factory and its parameter types in a namespace under the folder of `src/` that holds its subject, such as `furniture`.
- Put the declarations and the family's data under `src/internal/`.

In a production, keep them in the production's source.
