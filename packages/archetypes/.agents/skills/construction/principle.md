# Model and environment declarations

Identify the use that needs the declaration. Check what the user must control and what a consumer must observe. Test whether an existing composition already expresses it. Keep a distinct family or variant only for a distinct requirement. Reconsider redundant options, missing constraints and assumptions that work for one specimen. Changing SDK calls alone leaves these questions open.

## Owners

| Owner | Role |
| --- | --- |
| Model declaration | Dimensions, parts, connections, joints, materials, mass inputs and contact sites |
| Environment declaration | Model references, spaces, authored frames, placement relations, passages, lights and required clearances |
| Compiler | Draws, constraint resolution, geometry, placement, physical properties, fit, routing, checks, work selection and reuse |

## Recognize a bypass

Judge an expression by what it decides. Write ordinary arithmetic directly when composing authored parameters. For example, `width / 2` can state the intended width of each of two equal panels. A formula for centre of mass, support or clearance belongs to the compiler even when it uses one operator.

Use SDK builders to return declarations. Leave dependent measurements, solved placements and verdicts to compiler queries. Keep domain algorithms, heuristics, fallbacks and caches out of the entire declaration path, including shared helpers, callbacks and data tables. Do not wrap arithmetic in a helper to hide its purpose.

## No motion

Declare rest frames, axes, limits, coupling relations and fixed paths such as ride tracks. Declare actions, timing and traversal through the motion SDK. The compiler evaluates couplings and movement. Keep playback functions and sampled poses out of archetypes.

## Missing capabilities

Extend the owning SDK contract and compiler service for the general requirement. Pass family data explicitly. Never branch on a family name or disguise its algorithm as a compiler wrapper.

In a production, leave the installed package unchanged. Send the package owner the smallest declaration that fails, with its findings.
