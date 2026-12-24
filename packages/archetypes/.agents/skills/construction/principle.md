# Declarations

Identify the use that needs the declaration. Check what the user must control and what a consumer must observe. Test whether an existing composition already expresses it. Keep a distinct family or variant only for a distinct requirement. Remove redundant options, add missing constraints and replace assumptions that hold for one specimen.

## Owners

| Owner | Role |
| --- | --- |
| Model declaration | Dimensions, parts, connections, joints, materials, mass inputs and contact sites |
| Garment declaration | Pieces, seams, fabric, support states, closures and required coverage |
| Environment declaration | Model references, spaces, authored frames, placement relations, passages, lights and required clearances |
| Compiler | Draws, constraint resolution, geometry, placement, physical properties, fit, routing, checks, work selection and reuse |

## Recognize a bypass

Write ordinary arithmetic directly when composing authored parameters, such as the width of each of two equal panels. A formula for centre of mass, support or clearance belongs to the compiler even when it uses one operator.

Use SDK builders to return declarations. Leave dependent measurements, solved placements and verdicts to compiler queries instead of storing their results. Keep domain algorithms, heuristics, fallbacks and stores out of the entire declaration path, including shared helpers, callbacks and data tables.

Delete a bypass whole, with its helpers and data, and declare the relation it computed. Its size, its users, its passing tests and the effort spent on it are no reason to keep it.

## No motion

Declare what the object or space permits: rest frames, axes, limits, coupling relations and fixed paths such as ride tracks. Declare actions, timing and traversal through the motion SDK. The compiler evaluates couplings and movement. Keep action names, playback functions and sampled poses out of the declaration.

## Missing capabilities

When the SDK cannot express a relation, report it to the compiler owner as one general capability that takes the family's data as input and names no family, body part or action. Never branch on a family name or disguise a family's algorithm as a compiler wrapper. Accept the capability only when another family, written after it, compiles from its declaration alone.
