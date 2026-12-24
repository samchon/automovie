# Write a family

Define a family by what its members let the cast do. Every size and variant must keep each contact site usable, on the coarse staging model and on the detailed form.

State first what every variant must fit, bear or let turn. Then declare [dimensions](dimensions.md), parts, connections, joints with their limits and couplings, contact sites, the total mass with each part's share, and the friction, restitution, damping and stiffness of each material with a source. Leave unknown what no source states.

State a facet count only where the thing has that many sides or pieces. Leave the facets of a round shape to the compiler.

Declare each connection once, by part occurrence, authored edge and oriented span. When a variant lacks an optional part, remove or redeclare its mass, constraints and usable sites together.

## Contact sites

Declare the visible surface, collider and usable region from the same feature dimensions, in the frame of the part that carries them. The compiler finds the free space around the region, so name neither an approach nor a use.

A place that only a body decides, such as where one kneels or grips, is optional. Offer it beside a site over the whole surface.

## Place the files

In this package, put public declarations and their parameter types under `src/models/` or `src/environments/` by subject, and private helpers and data under `src/internal/`. In a production, keep them in the production's source.
