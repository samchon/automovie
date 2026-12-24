# Write a family

Define a family by what its members let the cast do, and state first what every variant must fit, bear or let turn. Keep a distinct family or variant only for a requirement that no existing composition expresses.

Declare its [dimensions](#dimensions), parts, connections, joints with their limits and couplings, and [contact sites](#contact-sites). Give the total mass and each part's share only where a use reads them, as when the thing is carried, struck, falls, keeps its balance or presses on something that yields. Give friction, restitution, damping and stiffness, with a source, only to a material that slides, bounces or bends in use. Leave unknown what no source states.

- Declare each connection once, by part occurrence, authored edge and oriented span, in the frame of the part that carries it. A turn written in the frame of the model is wrong once the part is turned.
- When a variant lacks an optional part, remove or redeclare its mass, constraints and usable sites together.
- State a facet count only where the thing has that many sides or pieces. Leave the facets of a round shape to the compiler.

## Dimensions

Define each measure by its landmarks, path, units and reference pose. An angle of use is a pose, never a dimension.

- **Published range:** the values a seed draws from when the author states nothing. It never limits an author, whose stated size takes any positive value, whatever a norm or a maker allows.
- **Limit of the form:** what the shape itself needs, such as a bore that stays inside its wall. Declare it as a constraint. A constraint that couples dimensions makes a seed draw them together, and fixing one leaves unrelated draws unchanged.
- **Dependent dimension:** declare it by reference to its inputs and a relation that evidence supports for every member of the family. Until then, expose the ratio as a parameter and keep the specimen's value in a preset. A named constant leaves the ratio hardcoded.

## Contact sites

Every size and variant keeps each contact site usable, on the coarse staging model and on the detailed form. Declare the visible surface, collider and usable region from the same dimensions, in the frame of their part. The compiler finds the free space around the region, so name neither an approach nor a use.

A place that only a body decides, such as where one kneels or grips, is optional. Offer it beside a site over the whole surface.

## Spaces

Start with what must happen in the space. A doorway may need to admit a person carrying a tray while another opens the door, which the clear width of the frame alone cannot express. Name the supports, openings and destinations that an action depends on, and the state in which each passage must remain usable.

## Place the files

In this package, put public declarations and their parameter types under `src/models/` or `src/environments/` by subject, and private helpers and data under `src/internal/`. In a production, keep them in the production's source.
