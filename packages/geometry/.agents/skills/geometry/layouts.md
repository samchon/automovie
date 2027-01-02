# Assemble a layout

Identify results by occurrence and role even when a part and a contact share a name.

Key each measurement by whether it was supplied or drawn. Preserve distinct limits even for equal values.

Check layout relations even between fixed objects.

Measure each slot's size limits along the receiving frame's axes. Rotate the parent independently of the supplied part and verify the same limits on nested and copied occurrences.

## Travel along a course

Use the same stations for model repeats and part courses. Check that each copy starts in its own frame.

- **Shared ends:** require an open path with turns enabled, open travel, an explicit count, a positive link length strictly below the path length (including for one copy), and omitted spacing or numeric spacing equal to the link length; subtract `(count - 1) * link` from path length even when travel is omitted and reject negative results; never use the independent-copy counting tolerance to admit an overlong chain; check adjacent pins coincide within tolerance between samples; reuse the midpoint and check every resulting interval against the original tolerance; estimate the subdivision count as the square root of largest combined error over tolerance for a steady turn.
- **Independent copies:** for a naturally closed oval or path derive pitch from lap and count when spacing is equalized, or keep a fixed pitch when it leaves a shorter seam gap; check period = lap / pitch times step magnitude for both signs; move the last copy across a short gap in the corresponding fraction of a step and past the first position for the rest; close an open path by returning from the last copy and excluding the unused tail, or from the last listed place for explicit places; in distance mode measure arc length on oval/path and chord elsewhere, rejecting zero-length chords including a straight return; weld duplicate samples at the lap seam of a rigid link path before measuring copy distances, require strictly increasing distances and a matching final and starting frame.

The pin placement, frame centering and period procedures are recorded in the JSDoc of `packages/geometry/src/internal/model-runtime/modelCourse.ts` and [the design record](../../../../../.wiki/ci-engine/instruction-moves.md); the owning course tests guard them.

## Connections

Derive both mating features from their connection so a dimension edit moves them together.

If a cut or missing part invalidates a connection, mass, constraint or site, omit that item. Report the cause and build the rest.

## Edits

Treat the dependency plan's `affected` result as an upper bound. Check which inputs each candidate actually read.

Inspect both the region a part left and the one it now occupies. Include the volume swept by moving parts.
