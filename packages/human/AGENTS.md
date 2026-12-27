# Human

`@automovie/human` decides what a person is and gives it to the other packages as data: body parameters and measurements, form, skeleton, joint limits, strengths, masses, contact sites, face channels, skin and binding, color, hair and garment-wearer queries. Likeness from photographs, strand physics and photographed skin texture are out of scope.

For every change that can affect the picture, [inspect the face and whole figure together](.agents/skills/inspection/SKILL.md) and [verify the change](.agents/skills/verification/SKILL.md#accept-a-change), including changes to defaults, shared geometry and performance.

| Task | Skill |
| --- | --- |
| Study a part before shaping it, or record the basis of a formula | [Research](.agents/skills/research/SKILL.md) |
| Write a law or measure, join parts, place joints, bind, color or store the skin, or grow hair | [Construction](.agents/skills/construction/SKILL.md) |
| Judge first impressions, inspect the figure or start a repair | [Inspection](.agents/skills/inspection/SKILL.md) |
| Test, profile or accept a change | [Verification](.agents/skills/verification/SKILL.md) |
| Check public contracts and evidence clauses | [Contracts](.agents/skills/contracts/clauses.md) |

## One law for every person

Never correct one person, pose or garment by a branch, an offset or a constant of its own. Correct the law, the join or the binding for every person.

- [Calculate as little as the picture needs](../../.agents/skills/optimization/work.md#method). Shape a muscle or a fold by a law over measures and joint angles, lay hair once at rest, and simulate no tissue or moving strand.
- Use one resolved body, skeleton and joint table for the polygon man, realistic skin, motion and garment fitting.
- Refuse only a damaged archive or a request that describes no person.

## Authority

What is done with a body belongs to others:

| Owner | What it decides and calculates |
| --- | --- |
| `@automovie/geometry` | Lofting, solids, garment cuts, implicit skinning, joint ranges, mass properties |
| `@automovie/physics` | Contact mechanics, and cloth on the wearer at rest and in a pose |
| `@automovie/kinematics` | Pose solves, motion, balance and timing |
| `@automovie/render` | Drawing and shading, also of the polygon man |
| `@automovie/film` | Cameras, lighting and lip-sync |
| `@automovie/recovery` | Parameters from photographs |

Never write a substitute here for the work of another owner. When you find one, report it to that owner and build nothing more on it.

- Never ask an owner for a rule made for a human part, such as a knee, a palm or a lid. State the general law that is missing, or the datum that any body could state, and leave it to the owner.

## Contracts

Solve a fit, infer a joint center or select a contact only in a registered query with every input explicit. Keep assembled skin a closed manifold with consistent outward winding and zero open boundary edges.

- In shipped source, import no workspace package other than the public roots of `@automovie/geometry` (never `src/internal/`) and `@automovie/interface`, and no `node:` module or `three`. Keep preparation stateless across requests, with [no module-level cache or `WeakMap`](../../.agents/skills/optimization/reuse.md#decide).

## Polygon man

The polygon man is the rigid figure of motion verification and diffusion hints. Correct its radii, lengths and frames from measurements. Only the user changes its primitives, segment count or style.
