# Assemble a layout

Identify results by occurrence and role even when a part and a contact share a name.

Key each measurement by whether it was supplied or drawn. Preserve distinct limits even for equal values.

Check layout relations even between fixed objects outside the simulation.

Measure each slot's size limits along the receiving frame's axes. Rotate the parent independently of the supplied part and verify the same limits on nested and copied occurrences.

## Travel along a course

Use the same stations for model repeats and part courses. Check that each copy starts in its own frame.

### Shared ends

For `sharedEnds`, place the first rear pin half a link before the start at rest. Advance only this pin along the path by one link length per signed numeric step or one meter per unit in distance mode. From each rear pin, choose the first point ahead one link length away in a straight line. Locate this pin once and use it as the next link's rear pin. Center each frame between its pins with `+Z` toward the front pin.

Require an open path with turns enabled, open travel and an explicit count. Require a positive link length strictly below the path length, including for one copy. Accept only omitted spacing or numeric spacing equal to the link length.

Test model repeats and part courses at zero travel capacity and just to either side. Subtract `(count - 1) * link` from path length even when travel is omitted. Reject any negative result. Never use the counting tolerance for independent copies to admit an overlong chain.

Sample all links at common travel values through left and right bends. Retain only the ends of each initial interval of uniform translation. Check that adjacent pins coincide within tolerance between samples.

Add the midpoint translation error to the tip displacement from rotation. For a steady turn, divide the largest combined error by the tolerance and take the square root to estimate the subdivision count. Reuse the midpoint and check every resulting interval against the original tolerance.

### Independent copies

For each signed numeric step, advance one pitch along an oval or path, or one place on other courses.

For a naturally closed oval or path, derive the pitch from the lap and count when spacing is equalized. Keep a fixed pitch even when it leaves a shorter gap at the seam. For numeric travel, divide the lap length by the pitch and multiply by the magnitude of the step to check the period. Test both signs. Move the last copy across a short gap in the corresponding fraction of a step and past the first position for the rest of that step.

When travel closes an open path, return from the last copy and exclude the unused tail. For explicit places, return from the last listed place. Use one numeric step for the straight return to the start or the chord length in distance mode.

For `"distance"`, measure arc length on an oval or path. Elsewhere use the chord between successive frame origins. Reject zero-length chords, including a straight return, only in this mode. Check numeric travel on a circle with coincident origins and distinct orientations.

Weld duplicate samples at the lap seam of a rigid link path before measuring distances from each copy. Check that the distances increase strictly and the final frame of a lap matches the starting frame.

## Connections

Derive both mating features from their connection so a dimension edit moves them together.

If a cut or missing part invalidates a connection, mass, constraint or site, omit that item. Report the cause and build the rest.

## Edits

Treat the dependency plan's `affected` result as an upper bound. Check which inputs each candidate actually read.

Inspect both the region a part left and the one it now occupies. Include the volume swept by moving parts.
