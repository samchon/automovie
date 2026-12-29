# Write a family

Define a family by what every variant must fit, bear or let turn. Compose an unlisted object or covering from public primitives in the production that needs it. Add a family or variant to the package only for a requirement that no existing composition expresses.

Keep unrelated objects and coverings in separate families even when they use the same profiles, panels or fasteners.

Declare [dimensions](#dimensions), parts, connections, joints with limits and couplings, and [contact sites](#contact-sites).

- Give total mass and each part's share only for uses that read them, such as carrying, impact, falling, balancing or pressing on a yielding surface.
- State a measured mass or the real density of the material. Never change a density or a volume to reach a mass.
- Distinguish a mass of zero, which weighs nothing, from an unknown mass, which no source gives, and from an unrequested mass, which no use reads. Never write one for another. When the contract cannot state an unknown mass, report the [missing capability](principle.md#missing-capabilities).
- State friction, restitution, damping and stiffness with sources only for materials that slide, bounce or bend in use. Leave unsourced values unknown.
- Compose a thing with `AutoMovieArchetypePart` from solids, frames, supplied models and other parts. Publish on each assembly the ports, controls and sites its users need. Name only what a child publishes, never what it holds inside.
- Declare each connection once, between two named ports in the frames of their own parts. A hinge turns about the port's `+Y`, and a slide runs along it. A turn in the model's frame becomes wrong when the part turns.
- Join with `AutoMovieArchetypePart.fixed` only what never comes off. Declare a piece that someone can take away, such as a magazine or a key, as a model of its own.
- To aim the axis of a joint, turn both of its ports alike. Turning only one also turns the piece on it.
- Let an option for the state at rest change only the `home` of a joint. Its axis, range and coordinate must keep their meaning, so that one motion plays from either state.
- For a repeated part, declare one use. For individual placements, declare `copies` with `AutoMovieArchetypePart.repeat`. Specify the count, spacing or positions. Give each copy a key and name the copy by it in connections and couplings. For repetition along a path, declare a `course` instead. Without either field the use stands once without a key. Empty `copies` places nothing.
- When a drawn or symbolic size determines a count, state the spacing on a `course` and leave the count to the compiler. Never count from the size's default.
- Accept zero for a count where the thing can lack the piece. Give the count a least value above zero only where the thing cannot exist without it.
- When an option of the function leaves a part or a joint out of the declaration, leave out or redeclare together everything that rests on it: its mass, constraints, controls, couplings, mirrored pairs and usable sites, and every public name that forwards them. Under a [declared choice](#dimensions) the compiler leaves them out.
- State a facet count only where the thing has that many sides or pieces. Leave the facets of a round shape to the compiler.

## Dimensions

Define each measure by its landmarks, path, units and reference pose, with explicit reference figures and choice option tables rather than buried constants. An angle of use is a pose, never a dimension.

- Publish the range for seeded draws when the author omits a size. Never cap a stated positive size by that range, a norm or a maker's limits.
- Declare every shape limit, such as keeping a bore inside its wall, as a constraint on the options that require it. The seed must draw coupled dimensions together. Fixing one must leave unrelated draws unchanged.
- Declare a dependent dimension by reference to its inputs and an evidence-backed relation that holds across the family. Until then, expose the ratio as a parameter and keep the specimen's value in a preset, never in a hardcoded constant.
- Give the same joints, controls, sites, solids, mass and findings for a number and for a named dimension of the same value. Never test in the source whether an input is a number.
- State a member that exists only at some sizes as a declared choice that the size decides. Put `when` on one row that comes or goes, such as an optional handle. Write `variants` for clauses that replace each other, such as a hinge and a fixed join of the same lid, and let only one of them hold at a time. What rests on an absent row goes with it, so repeat no condition there. When the contract cannot state the choice for that member, report the [missing capability](principle.md#missing-capabilities).
- Keep symbolic measures flat and bounded in size. Use closed forms for dependent geometry. Nested iterations can expand the expression tree exponentially.

## Visual detail

State the physical shape of each solid as its `element`, and its high-detail form as its `drawing` in the same local frame. A solid without a `drawing` shows its physical shape in both modes. Keep dimensions, physical cells, ports, joint axes, contact sites, masses and inertia identical in both modes.

- State `detail` on the use of a part or on one of its copies, never inside the family. Omission follows the enclosing use and ends at `"low"`.
- Join two drawn surfaces with `AutoMovieArchetypePart.seam`. It shows only where both ends are in `"high"` detail, and it never holds the parts together.
- For a declaration of a whole model, expose `detail` on the family and default to `"low"`. In `"low"`, return the original surfaces before constructing any drawings. In `"high"`, supply the complete list of replacements to `AutoMovieArchetypeDetail.apply(model, { detail, drawings })`. An empty list selects the original surfaces.

For a smooth surface, sketch 2D profiles with `AutoMovieArchetypeSketch.section` at successive positions along the solid. Bind the profiles to the dimensions that locate its joints and contacts. Declare the drawing with `AutoMovieArchetypeSketch.loft`. Leave curve interpolation and mesh generation to the compiler.

## Contact sites

Keep contact sites usable at every size and variant on both the coarse staging model and detailed form. Declare the visible surface, collider and usable region from the same dimensions in the part's frame. State `surface` and `holds` on each site. Never encode use in a closed kind or name a use or approach. The compiler finds the surrounding free space.

A body-specific position, such as where to kneel or grip, is optional. Offer it alongside a site covering the whole surface.

### Site names and frames

Name each site as `<side><Part><Role>` in camelCase, such as `leftGrip`, `doorGrip` or `frontLeftWheelRest`. When a model has one site of a role, name the role alone. Name a joint and the control that publishes it after what they move, such as `door`, `lid` or `trigger`, with no role. Give a joint and a site of one part different names, such as `trigger` and `triggerFace`, and never write a suffix that only the compiler adds.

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
- For a site round a bar, place the origin on the bar's axis in the middle of the held length, and state the radius in its `span` surface.
- For other sites, place the origin in the middle of the bearing surface. Give an edge its own site instead of offsetting the surface's origin.
- Place `left` on the model's own left when looking along `+Z` (`+X`). On a model without a front, put the axis before the side.
- Declare every mirrored pair of joints, sites and ends explicitly in `rig.symmetries`. On an assembly, name them by control or public site, never by port. Never infer the opposite side from a site or joint name.
- List in `values` each coordinate whose sign the mirror changes, including joints on the mirror plane. Across `X = 0`, a turn about the same axis on both sides keeps its sign for `+X` and changes it for `+Y` or `+Z`. A slide does the opposite.

## Spaces

Start with the action. Name its supports, openings and destinations and the state in which each passage must remain usable. Frame width alone cannot tell whether one person can carry a tray through a doorway while another opens the door.

Compose the space with `AutoMovieArchetypeSpace`. Place each part by a named use, install a door or window as a part in its wall opening, and nest named child spaces, so that the same room can stand twice in one building.

## Place the files

In this package, group public declarations and their parameter types by purpose. Keep private helpers and data under `src/internal/`. In a production, keep declarations in the production's source.

| Declaration | Folder | Named after |
| --- | --- | --- |
| A part, shape, contact or connection that unrelated subjects share | `src/primitives/` | The result |
| A relation between slots the caller fills | `src/templates/` | The relation |
| A subject with its own dimensions, composed from templates and primitives | `src/models/`, by subject | The subject |

If no template covers a subject, keep it under `src/models/` and document the missing relation.

- Put primitive bodies in `src/internal/primitives/` and template bodies in `src/internal/templates/`, one function per file. Each public function only delegates to its body.
- Limit each body to helpers in its own folder, `@automovie/interface`, public primitives and the core operations named by the composition check. Templates may also use other public templates.
- Never depend on a family builder or public subject, even through a helper, barrel or alias. If a declaration needs part of a private builder, make that part a public primitive first.

In this repository, `src/environments/` ships the place functions until they move to `@automovie/environments`.

- Repair a place function there under the [environment contract](../contracts/environments.md), and add no new one. Write a new primitive or template of places in `@automovie/environments`, and compose a finished place in the production that needs it.
- Never name `@automovie/environments` in a manifest, type, test or example of this package. The caller binds things to places through the types of `@automovie/interface`.
