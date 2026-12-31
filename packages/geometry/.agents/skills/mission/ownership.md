# Assign an operation

Assign work by responsibility. If existing code belongs elsewhere, flag it for migration and put new work with its owner.

## Geometry

| Area | Responsibilities |
| --- | --- |
| Math | Binary64 arithmetic, exact predicates, certified numerics, root isolation, linear systems, linear and quadratic programming, reproducible draws and general samplers |
| Shapes | Curves, lofts, constructive solid geometry, mesh winding, skinning, garment cuts, surface binding and static pattern wrapping |
| Models and spaces | Model runtime, part and space assembly, joint ranges, mass properties, static layouts, static support loads and model dependency planning |
| Queries | Static spatial queries and closed-form steady stream profiles |
| Records | Headless codecs, digests, text ordering and retained capture record readers needed below `@automovie/render` |

## Other owners

| Package | Responsibilities |
| --- | --- |
| `@automovie/human` | Anatomical modeling |
| `@automovie/kinematics` | Rig construction, pose solving, scheduling and balance over compiled motion |
| `@automovie/physics` | Clearance over time, contact mechanics, physical durations, coupled dynamics and simulation |
| `@automovie/render` | Scene drawing, GPU pass planning and irradiance probe shading |
| `@automovie/film` | Film compilation, camera placement, take admission and broadcast loudness targets |
| `@automovie/compiler` | SDK query planning, sessions and cross-request stores |
