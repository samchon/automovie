# The compiler builds every model

Every model goes through the model compiler and the shared bases. The compiler can share, skip and reuse only the work declared to it.

A family is one kind of object, animal or garment whose variants share one set of declarations. A shared base is the compiler, one of its services or a service of this package that several families use.

## Owners

| Owner | Role |
| --- | --- |
| Family | Only declares its dimensions, parts, connections, joints with their axes and limits, materials, mass properties and contact sites |
| `@automovie/core` | Holds the model compiler, which `@automovie/human` uses too, and every service that knows no family. They compute the geometry, meshes, mass, placement, fit and checks |
| Shared services of this package | Compute only what depends on a kind of family, such as the pieces of a garment |
| `@automovie/motions` | Alone moves the finished model |

A family's own measurements and design choices stay with the family. Pass them to the compiler as values.

## What a family never holds

- A loft, sweep or boolean
- Mesh joining or normals
- A mass calculation
- A solver, search or fit
- A cache
- A check of its geometry, fit or clearance
- Motion

A helper belongs to the family that calls it. Moving a calculation into a helper under `internal` leaves it forbidden.

## Recognize a bypass

Take each calculation that the family holds, and ask two questions:

- Is its result a vertex, a face, a normal, a mass, an inertia, a pose or a verdict?
- Does another family need the same calculation with other values?

If either answer is yes, it bypasses a base. Declare the values it works from and let the base compute the result.

If both answers are no, it belongs to the family. A formula that derives one of the family's dimensions from its others is such a calculation.

## No motion

Archetypes holds each joint, its axis, limits and couplings, and the rest pose. Whatever moves them over time belongs to Motions: gaits, strides, poses and expressions over time, rides, swings, conveyors, towing, waves, firing, reloading, clocks, tracks and playback.

Anything that takes a time, a phase, a speed or a clock, or is stated over one, is motion. This holds for a table of values as well as for a function. A joint coupling that takes only joint values is not motion.

## When a base lacks a capability

Extend the base for every family with the same need, in the package that [owns it](#owners). Give it the family's data as values. Never add a version, branch or option for one family.

In a production, leave the installed package unchanged. Send the package owner the smallest declaration that fails, with its findings.
