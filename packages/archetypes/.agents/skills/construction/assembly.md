# Assemble a family

Use `AutoMovieArchetypePart.assemble` to combine solids, frames, [supplied models](slots.md) and other parts. Use only each child's public names and publish the ports, controls and sites callers need.

## Connections

Connect each pair of ports once in their own frames. Use `AutoMovieArchetypePart.fixed` only for permanent joins. Declare a removable piece as a separate model.

A hinge turns about the port's local `+Y` in degrees. A slide travels along it in meters. Rotate both ports alike to aim the joint without rotating the attached piece.

Declare limits and couplings. Use `"endless"` only for an unbounded hinge.

Let a rest option change only `home`, the coordinate where the ports align. Keep the axis, range and coordinate meaning fixed across rest options.

## Repetition

Declare one use for repeated parts. Never combine `copies` and `course` on the same use.

| Placement | Declaration |
| --- | --- |
| One unkeyed occurrence | Omit both fields |
| Individual placements | Pass keyed `copies` to `AutoMovieArchetypePart.repeat`. An empty list places nothing. |
| Line of specified length, oval or path | Give the `course` a count or spacing. Use spacing when a drawn or symbolic length determines the count. |
| Line without a length | Give the `course` both a count and spacing in meters. |
| Circle, or a chain without a `shape` | Specify `course.count`. |
| Scatter on a face | Use `course.scatter` with either `course.count` or `course.scatter.density`. |

Name each repeated occurrence by key in joins and couplings. Give an individual copy a frame only when no join places it.

Never derive a count from a size's default. Set `course.least` to zero when the group may be absent. Require a positive minimum only when the assembly needs the group.

## Optional members

When a builder omits a part or joint, remove or redeclare its mass, constraints, controls, couplings, mirrored pairs, usable sites and forwarded names together.
