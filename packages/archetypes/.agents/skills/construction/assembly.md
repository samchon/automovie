# Assemble parts

Use `AutoMovieArchetypePart.assemble` to combine solids, frames, [supplied models](slots.md) and other parts. Refer only to each child's public names and publish the ports, controls and sites callers need.

## Connections

Connect each pair of ports once in their own frames. Use `AutoMovieArchetypePart.fixed` only for permanent joins. Declare a removable piece as a separate model.

Specify hinge turns about the port's local `+Y` in degrees and slides along it in meters. Rotate both ports alike to aim the joint without rotating the attached piece.

Use `"endless"` only for an unbounded hinge.

Let a rest option change only `home`, the coordinate where the ports align. Keep axis, range and coordinate meaning fixed across rest options.

## Repetition

Declare one use for repeated parts. Never combine `copies` and `course` on the same use.

| Placement | Declaration |
| --- | --- |
| One unkeyed occurrence | Omit both fields |
| Individual placements | Pass keyed `copies` to `AutoMovieArchetypePart.repeat`; pass `[]` for none |
| Line of specified length, oval or path with independent copies | Give `course` a `count` or `spacing`; use `spacing` when a drawn or symbolic length determines count |
| Line without a length | Give `course` both `count` and numeric `spacing` in meters |
| Filled intervals on a stated line | Use `course.fill` without `count`, with optional `spacing: { most }` |
| Circle or chain without a `shape` | Specify `course.count` |
| Scatter on a face | Use `course.scatter` with either `course.count` or `course.scatter.density` |

Address repeated occurrences by key in joins and couplings. Give an individual copy a frame only when no join places it.

Never derive a count from a size's default. Set `course.least` to zero when the group may be absent. Require a positive minimum only when the assembly needs the group.

### Linked copies

For end-to-end links, set `sharedEnds: true` on an open path with turns enabled. Keep `link` positive and shorter than the path, state `count` explicitly, omit `spacing` or set it to `link`, and leave travel open. Available travel must be nonnegative and zero permits no travel; each link keeps its straight length through bends.

Verify pin alignment, neighbor clearance and attachment positions through bends, at both stops and on return.

### Independent travel

Use `"distance"` to advance one metre per coordinate unit; chords must be nonzero, including straight returns. A finite nonzero step advances one pitch on an oval or path or one place on a line or circle; negative reverses travel, and a circle requires a numeric step. When `closed: true` closes a line or open path, skip any unused tail.

Verify displacement after changing course length or count, the last copy across the wrap or straight return, and both signs of a numeric step.

## Optional members

When a builder omits a part or joint, remove or redeclare its mass, constraints, controls, couplings, mirrored pairs, usable sites and forwarded names together.
