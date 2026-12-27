# Write a family

Define a family by what every variant must fit, bear or let turn. Compose an unlisted object or covering from public primitives in the production that needs it. Add a family or variant to the package only for a requirement that no existing composition expresses.

Share a primitive across families when it describes the same part or relation. Keep unrelated objects and coverings in separate families even when they use the same profiles, panels or fasteners. Expose each primitive independently of the families that use it.

Declare [dimensions](#dimensions), parts, connections, joints with limits and couplings, and [contact sites](#contact-sites).

- Give total mass and each part's share only for uses that read them, such as carrying, impact, falling, balancing or pressing on a yielding surface.
- State friction, restitution, damping and stiffness with sources only for materials that slide, bounce or bend in use. Leave unsourced values unknown.

- For repeated parts, joints or sites, declare one copy and its course in `repeats`. Specify the required count, spacing or positions. Identify each occurrence in connections and couplings.
- Declare each connection once by part occurrence, authored edge and oriented span in the part's frame. A turn in the model's frame becomes wrong when the part turns.
- When a variant lacks an optional part, remove or redeclare its mass, constraints and usable sites together.
- State a facet count only where the thing has that many sides or pieces. Leave the facets of a round shape to the compiler.

## Dimensions

Define each measure by its landmarks, path, units and reference pose, with explicit reference figures and choice option tables rather than buried constants. An angle of use is a pose, never a dimension.

- Publish the range for seeded draws when the author omits a size. Never cap a stated positive size by that range, a norm or a maker's limits.
- Declare every shape limit, such as keeping a bore inside its wall, as a constraint on the options that require it. The seed must draw coupled dimensions together. Fixing one must leave unrelated draws unchanged.
- Declare a dependent dimension by reference to its inputs and an evidence-backed relation that holds across the family. Until then, expose the ratio as a parameter and keep the specimen's value in a preset, never in a hardcoded constant.
- Keep symbolic measures flat and bounded in size. Use closed forms for dependent geometry. Nested iterations can expand the expression tree exponentially.

## Visual detail

Expose `detail` on the family and default to `"low"`. Keep its dimensions, physical cells, joint axes, contact sites, masses and inertia identical in both modes.

- In `"low"`, return the original part surfaces before constructing any drawings.
- In `"high"`, target each replacement at a rigid part or feature in its local frame. Supply the complete list to `AutoMovieArchetypeDetail.apply(model, { detail, drawings })`. An empty list selects the original surfaces even in high detail.

For a smooth surface, sketch 2D profiles with `AutoMovieArchetypeSketch.section` at successive positions along the part. Bind the profiles to the dimensions that locate the part's joints and contacts. Declare the loft with `AutoMovieArchetypeSketch.loft`. Leave curve interpolation and mesh generation to the compiler.

## Contact sites

Keep contact sites usable at every size and variant on both the coarse staging model and detailed form. Declare the visible surface, collider and usable region from the same dimensions in the part's frame. State `surface` and `holds` on each site. Never encode use in a closed kind or name a use or approach. The compiler finds the surrounding free space.

A body-specific position, such as where to kneel or grip, is optional. Offer it alongside a site covering the whole surface.

### Site names and frames

Name each site as `<side><Part><Role>` in camelCase, such as `leftGrip`, `doorGrip` or `frontLeftWheelRest`. When a model has one site of a role, name the role alone. Name a joint after what it moves, such as `door`, `lid` or `trigger`, with no role.

| Role | Meaning | `+Y` |
| --- | --- | --- |
| `grip` | A hand closes round or holds it; a second grip is `supportGrip` | Out of the thing, toward the palm |
| `push` | An open hand or foot presses on it | Out of the thing |
| `wear` | A body lies in or under it | Toward the body |
| `seat` | Carries a pelvis | Up |
| `rest` | The thing stands or lies on it | Out of the thing, toward the ground |
| `top` | Something rests on it | Up |
| `inside` | Bottom of a hollow | Up, into the hollow |
| `mouth` | Matter, liquid or a limb passes through it | Out of the thing |
| `tip` | Working point | On beyond the thing |
| `edge` | Working line or line a foot stands on | Out of the thing |
| `face` | Surface that strikes, shows or bears | Out of the thing |
| `mount` | Another thing attaches here | Out of the thing |

- Point `+Y` outward as listed in the table and `+X` along the bearing surface or span.
- For `seat`, place the site origin at the midpoint of the top front edge. Center the bearing surface half its depth behind that origin along local `-Z`.
- For other sites, place the origin in the middle of the bearing surface. Give an edge its own site instead of offsetting the surface's origin.
- Place `left` on the model's own left when looking along `+Z` (`+X`). On a model without a front, put the axis before the side.
- Declare every mirrored pair of joints, sites and ends explicitly in `rig.symmetries`. Never infer the opposite side from a site or joint name.

## Spaces

Start with the action. Name its supports, openings and destinations and the state in which each passage must remain usable. Frame width alone cannot tell whether one person can carry a tray through a doorway while another opens the door.

## Place the files

In this package, put public declarations and their parameter types under `src/models/` or `src/environments/` by subject, and private helpers and data under `src/internal/`. In a production, keep them in the production's source.
