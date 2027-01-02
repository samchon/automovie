# Occurrences

Treat each named placement of a thing or place as one occurrence. Use one registered definition when edits must reach all its occurrences.

## Identity

- Identify each occurrence by its path of authored names and keys, never by a list index.
- Declare seed and key for the compiler to derive variation so adding, removing or reordering a key preserves other occurrences' names, contents and draws.
- Address controls and state by occurrence path so operating one copy leaves sibling copies unchanged.
- Replace one occurrence's contents by key without copying the definition.

## Repetition

Declare keys, count or spacing once and let the compiler expand the group. Supply spacing along the line or path when length determines count.

When designing a row, allow zero unless the place requires a member. To declare an empty row whose counted form requires a positive count, use the keyed form if it accepts an empty list.

If the contract cannot repeat the subject, give each occurrence its own key and [report the missing capability](principle.md#when-a-capability-is-missing).

Use a finish for a pattern whose members no shot addresses; declare any individually addressed member as a separate occurrence.

## Placement and instancing

Keep each addressable occurrence's identity and frame independent of renderer mesh grouping. Leave batching and draw order to the renderer.

Name the occurrence and local frame an action targets. For a moving floor or mounted object, identify its carrier and preserve the local offset and orientation. Leave the approach curve, attachment times and departure to the motion declaration. Never derive them from gravity, collision or a simulation.
