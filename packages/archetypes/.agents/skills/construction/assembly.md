# Assemble a family

Use `AutoMovieArchetypePart.assemble` to combine solids, frames, [supplied models](slots.md) and other parts. Use only each child's public names and publish the ports, controls and sites callers need.

## Connections

Connect each pair of ports once in their own frames. Use `AutoMovieArchetypePart.fixed` only for permanent joins. Declare a removable piece as a separate model.

Specify hinge turns about the port's local `+Y` in degrees and slides along it in meters. Rotate both ports alike to aim the joint without rotating the attached piece.

Declare limits and couplings. Use `"endless"` only for an unbounded hinge.

Let a rest option change only `home`, the coordinate where the ports align. Keep the axis, range and coordinate meaning fixed across rest options.

## Repetition

Declare one use for repeated parts. Never combine `copies` and `course` on the same use.

| Placement | Declaration |
| --- | --- |
| One unkeyed occurrence | Omit both fields |
| Individual placements | Pass keyed `copies` to `AutoMovieArchetypePart.repeat`. Pass an empty list for no occurrences. |
| Line of specified length, oval or path with independent copies | Give the `course` a count or spacing. Use spacing when a drawn or symbolic length determines the count. |
| Line without a length | Give the `course` both a count and spacing in meters. |
| Circle, or a chain without a `shape` | Specify `course.count`. |
| Scatter on a face | Use `course.scatter` with either `course.count` or `course.scatter.density`. |

Name each repeated occurrence by key in joins and couplings. Give an individual copy a frame only when no join places it.

Never derive a count from a size's default. Set `course.least` to zero when the group may be absent. Require a positive minimum only when the assembly needs the group.

### Linked copies

For links joined end to end, set `sharedEnds: true` on an open path with turns enabled. Give the path a positive `link` length strictly shorter than the path, even for one copy. Specify `count` explicitly. Omit `spacing` or give the same number as `link`. Keep travel open. Require each link to keep its straight length through bends.

Leave travel calculation to the compiler. In verification, expect the available travel in meters to equal the path length minus `(count - 1) * link`. Require a nonnegative result even for stationary links. Allow no travel at zero.

For moving links, drive the first rear pin along the path. Use a finite nonzero `travels.step` for one link length per signed step or `"distance"` for one meter per unit. Keep the requested travel within the available length. Verify pin alignment, clearance between neighboring parts and the position of attachments through the bend, at both stops and on the way back.

### Independent travel

For independently placed copies, choose `travels.step` by what drives them.

- Use `"distance"` for one meter per coordinate unit regardless of spacing. Measure along an oval or path and between successive frame origins elsewhere. Require nonzero chords only for distance travel, including a straight return.
- Use a finite nonzero number for the coordinate change that advances one pitch along an oval or path, or one place on a line or circle. Use a negative step to reverse travel. Use a numeric step for a circle whose frames only rotate.

On an oval or a closed path, use `count` alone or a `most` or `least` spacing bound for even division. Use numeric `spacing` for a fixed pitch. For a shorter last gap, expect the last copy to reach the first position in a fraction of a numeric step and continue past it.

When travel closes a line or an open path with independent copies, skip the unused tail. Expect the straight return from the last copy to the first to take one numeric step or the chord length in meters with `"distance"`.

Verify the displacement after changing the course length or count. On a loop, check the last copy at the wrap and after a full step. Test both signs of a numeric step.

## Optional members

When a builder omits a part or joint, remove or redeclare its mass, constraints, controls, couplings, mirrored pairs, usable sites and forwarded names together.
