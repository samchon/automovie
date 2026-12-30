# Contact sites

Declare the visible surface, collider and usable region from the same dimensions in the part's frame. Keep the site usable at every size, variant and detail level.

State `surface` and `holds` for each site. Leave the action and approach to the caller and the surrounding free space to the compiler. Never restrict use to a fixed list of kinds.

Offer a body-specific position, such as a kneeling point, only alongside a site covering the whole surface.

## Site names and frames

Use camelCase in the order side, part, role, as in `frontLeftWheelRest`. Omit inapplicable qualifiers, as in `leftGrip` and `doorGrip`. Use the role alone for a unique site of that role.

Name a joint and its control after the moving part. Give its site a distinct name such as `triggerFace` for `trigger`. Never add a compiler-generated suffix.

For a model facing `+Z`, use `+X` for its own left. Name the axis before the side on a model without a front.

Point `+X` along the bearing surface or span. Choose `+Y` by role.

| Role | Surface | `+Y` |
| --- | --- | --- |
| `grip` | Handhold, with `supportGrip` for a second grip | Outward toward the palm |
| `push` | Contact for an open hand or foot | Outward |
| `wear` | Surface around or above the body | Toward the body |
| `seat` | Pelvic support | Up |
| `rest` | Surface the thing stands or lies on | Outward toward the ground |
| `top` | Support for another thing | Up |
| `inside` | Bottom of a hollow | Up into the hollow |
| `mouth` | Passage for material, liquid or a limb | Outward |
| `tip` | Working point | Beyond the tip |
| `edge` | Working line or foothold | Outward |
| `face` | Striking, display or bearing surface | Outward |
| `mount` | Attachment point | Outward |

Center the origin on the bearing surface except for seats and bars. Give an edge its own site.

- For a seat, use the midpoint of the top front edge. Center the bearing surface half its depth along local `-Z` from there.
- For a bar, use the midpoint of the held length on its axis. Give the radius in the `span` surface.

## Mirrored pairs

Declare mirrored joints, sites and ends explicitly in `rig.symmetries`. On assemblies use controls or public sites. Never infer a pair from names or identify it by ports.

List every sign-changing coordinate in `values`, including joints on the mirror plane.

Across `X = 0`, for turns about the same axis on both sides, keep the sign for `+X` and reverse it for `+Y` and `+Z`. Apply the opposite rule to slides.
