# Write a family

## Write the declarations

1. State what every variant must fit, bear or let turn.
2. Declare the [dimensions](dimensions.md) that decide it. Keep specimen measurements in presets. The declarations must work without any one preset.
3. Declare the parts each variant has.
4. Declare the [connections](assembly.md) between the parts.
5. Declare the joints at rest.
6. Declare the [contact sites](contacts.md).
7. Declare the materials and mass inputs. Return the SDK declaration.
8. Check the [declaration](../verification/declarations.md) and verify [form and fit](../verification/fit.md) through the public SDK.

| Declaration | State | Compiler result |
| --- | --- | --- |
| Dimension | Its unit, range and source, or its formula from other dimensions | The drawn value and the solution of coupled dimensions |
| Part | Its shape and the dimensions that size it | The vertices, faces and normals |
| Connection | The two parts, the authored edge on each and their orientation | The mating features and the placement |
| Joint | Its axis in the rest frame, its limits, the parts it carries and any coupling to another joint | The model at given joint values |
| Contact site | Its kind, extent, carrier and allowed travel | Its frame on the posed model |
| Mass | The total mass, with each part's share or relative density | Each part's mass, the centre and the inertia |
| Material | The material of each surface, with any measured friction or restitution | The coefficients of a material pair |

Select a variant by its authored options. Compose nested assemblies by reference. Follow the [missing capability rule](principle.md#missing-capabilities) when the SDK cannot express the required relation.

## Place the files

In this package:

- Put public declarations under `src/models/` or `src/environments/` by subject, and their parameter types in `@automovie/interface`.
- Keep private declaration helpers and family data under `src/internal/`.

In a production, keep them in the production's source.
