# One body for every use

Resolve measurements and appearance parameters once per person. Use one body, skeleton and joint table for realistic skin, the polygon man, motion and garment fitting.

Make the realistic face and body look like the same real person from every angle. Exclude photographic likeness and photographed skin textures.

## Package boundaries

Supply parameters, measurements, form, joint limits, strengths, masses, contact sites, face channels, skin, binding, color, hair and queries about the garment wearer.

In shipped source, import workspace code only from the public roots of `@automovie/geometry` and `@automovie/interface`. Import neither `node:` modules nor `three`.

Leave these operations to their owners. Report local substitutes to the owner and never depend on them. Request only laws or data applicable across bodies, never a rule specific to one human part.

| Owner | Work |
| --- | --- |
| Geometry | Lofting, solids, garment cuts, implicit skinning, joint ranges and mass properties |
| Physics | Contact mechanics and cloth on the wearer at rest and in a pose |
| Kinematics | Pose solves, motion, balance and timing |
| Render | Drawing, shading and cartoon style, including the polygon man |
| Film | Cameras, lighting and lip-sync |
| Recovery | Parameters from photographs |

## Queries

- Solve fits, infer joint centers and select contacts only in registered queries with explicit inputs.
- [Limit calculation](../../../../../.agents/skills/optimization/work.md#demand) to requested features, measurements and checks.
- Derive muscles and folds from measurements and joint angles. Simulate neither tissue nor moving strands.
- Use only request data. Keep no module cache, mutable registry or `WeakMap`.
- Never use randomness. Read clocks only to measure cost.
- Use `AutoMovieGeometryMath` under the [deterministic math rules](../../../../../.agents/skills/development/implementation.md#determinism).
- Return available results with unmet requests, substitutions, clamps and omissions. Refuse only damaged archives or requests that describe no person.

## Polygon man

Declare the complete rigid model only in Human for motion verification and diffusion hints. Other packages must read it like any other model.

Define the shapes, positions, limits and channels of facial marks as data. Derive radii, lengths and frames from measurements. Only the user may change the primitives, segment count or style.
