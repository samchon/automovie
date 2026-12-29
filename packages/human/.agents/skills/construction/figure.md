# One body for every use

Resolve each person's measurements and appearance parameters once. Use the same body, skeleton and joint table for realistic skin, the polygon man, motion and garment fitting. The realistic face and body must look like the same real person from every angle.

Supply parameters, measurements, form, joint limits, strengths, masses, contact sites, face channels, skin, binding, color, hair and garment-wearer queries. Leave photographic likeness and photographed skin textures out of the generator.

- Correct the law, join or binding for everyone. Never store coordinates, poses or tables in place of a law or adjust it for one person, pose or garment. Limit presets and capture lists to public inputs.
- [Limit calculation](../../../../../.agents/skills/optimization/work.md#method) to the requested features, measurements and checks. Shape muscles and folds from measures and joint angles. Lay hair once at rest. Simulate neither tissue nor moving strands.
- Solve a fit, infer a joint center or select a contact only in a registered query with every input explicit.
- Join parts under [Regions and seams](regions.md) to form a closed manifold.
- Use request data alone. Keep no module cache, mutable registry or `WeakMap`. Read no randomness and use clocks only to measure cost. Use `AutoMovieGeometryMath` for functions without exact rounding.
- Report unmet requests, substitutions, clamps and omissions alongside the available results. Refuse only a damaged archive or a request that describes no person.

## Package boundaries

In shipped source, import workspace code only from the public roots of `@automovie/geometry` and `@automovie/interface`. Import neither `node:` modules nor `three`.

| Owner | Work |
| --- | --- |
| Geometry | Lofting, solids, garment cuts, implicit skinning, joint ranges and mass properties |
| Physics | Contact mechanics and cloth on the wearer at rest and in a pose |
| Kinematics | Pose solves, motion, balance and timing |
| Render | Drawing, shading and cartoon style for any subject, including the polygon man |
| Film | Cameras, lighting and lip-sync |
| Recovery | Parameters from photographs |

Never implement another package's work here. Report any substitute to its owner and build nothing on it. Request only a general law or a datum any body can supply. Never request a rule for a particular human part.

## Polygon man

Declare the rigid model for motion verification and diffusion hints here alone. Supply a complete model that other packages read like any other. Define the shapes, positions and limits of its face marks and the channels they follow as data.

Correct radii, lengths and frames from measurements. Only the user changes the primitives, segment count or style.
