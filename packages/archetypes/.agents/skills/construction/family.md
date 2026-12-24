# Write a family

State first what every variant must fit, bear or let turn. The declarations must work without any one preset. Then declare:

| Declaration | State |
| --- | --- |
| [Dimension](dimensions.md) | Its unit, range and source, or its formula from other dimensions |
| Part | Its shape and the dimensions that size it, for each variant that has it |
| [Connection](#connections) | The two parts, the authored edge on each and their orientation |
| Joint | Its axis in the rest frame, its limits, the parts it carries and any coupling to another joint |
| [Contact site](#contact-sites) | Its place, extent, grip and matter |
| Mass | The total mass, with each part's share or relative density |
| Material | The friction, loss and give of its own matter, each with a source. Leave unknown what no source states |

State a facet count only where the thing has that many sides or pieces. Leave the facets of a round shape to the compiler.

Select a variant by its authored options. Compose nested assemblies by reference. Follow the [missing capability rule](principle.md#missing-capabilities) when the SDK cannot express the required relation.

[Check the declaration and the finished form](../verification/SKILL.md) through the public SDK.

## Connections

Declare each connection once. Identify a boundary by its part occurrence, authored edge and oriented span. Check that a dimension edit moves both sides of the connection together.

When a variant lacks an optional part, remove or redeclare its mass, constraints and usable sites together.

## Contact sites

Declare the visible surface, collider and usable region from the same feature dimensions. Locate the region in the frame of the part that carries it. The compiler finds the free space around it, so name neither an approach nor a use.

Attach a rigid accessory and its sites to the part that moves them. A collar follows the neck when the head turns. A flexible span depends on both anchors and any intermediate support.

A place that only a body decides, such as where one kneels or grips, is optional. Offer it beside a site over the whole surface.

Keep an item's dimensions and identity when its holder changes. Fit depends on both participants, their poses and the intended use, so recheck it through the travel when either changes.

## Place the files

In this package:

- Put public declarations and their parameter types under `src/models/` or `src/environments/` by subject.
- Keep private declaration helpers and family data under `src/internal/`.

In a production, keep them in the production's source.
