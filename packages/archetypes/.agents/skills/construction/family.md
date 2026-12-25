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

Every size and variant keeps each contact site usable, on the coarse staging model and on the detailed form. Declare the visible surface, collider and usable region from the same dimensions, in the frame of their part. State `surface` and `holds` directly on each site rather than encoding a use in a closed kind. The compiler finds the free space around the region, so name neither an approach nor a use.

A place that only a body decides, such as where one kneels or grips, is optional. Offer it beside a site over the whole surface.

### Site names and frames

Name each site as `<side><Part><Role>` in camelCase, such as `leftGrip`, `doorGrip` or `frontLeftWheelRest`. When a model has one site of a role, name the role alone. Name a joint after what it moves, such as `door`, `lid` or `trigger`, with no role.

| Role | Meaning | `+Y` |
| --- | --- | --- |
| `grip` | A hand closes round or holds it; a second grip is `supportGrip` | Out of the thing, toward the palm |
| `push` | An open hand or foot presses on it | Out of the thing |
| `wear` | A body lies in or under it | Toward the body |
| `seat` | Carries a pelvis; the front edge is `seatFrontEdge` | Up |
| `rest` | The thing stands or lies on it | Out of the thing, toward the ground |
| `top` | Something rests on it | Up |
| `inside` | Bottom of a hollow | Up, into the hollow |
| `mouth` | Matter, liquid or a limb passes through it | Out of the thing |
| `tip` | Working point | On beyond the thing |
| `edge` | Working line or line a foot stands on | Out of the thing |
| `face` | Surface that strikes, shows or bears | Out of the thing |
| `mount` | Another thing attaches here | Out of the thing |

- Place the origin in the middle of the bearing surface, `+Y` outward as listed in the table, and `+X` along the bearing surface or span. Give an edge its own site instead of offsetting the surface's origin.
- Place `left` on the model's own left when looking along `+Z` (`+X`). On a model without a front, put the axis before the side.
- Declare every mirrored pair of joints, sites and ends explicitly in `rig.symmetries`. Never infer the opposite side from a site or joint name.

## Spaces

Start with what must happen in the space. A doorway may need to admit a person carrying a tray while another opens the door, which the clear width of the frame alone cannot express. Name the supports, openings and destinations that an action depends on, and the state in which each passage must remain usable.

## Place the files

In this package, put public declarations and their parameter types under `src/models/` or `src/environments/` by subject, and private helpers and data under `src/internal/`. In a production, keep them in the production's source.
