# Occurrences

Treat each named placement of a thing or place as one occurrence. Use one registered definition when edits should reach all its occurrences.

## Identity

- Identify each occurrence by its path of authored names and keys. Never use a list index as its identity.
- Declare the seed and key for the compiler to derive variation. Preserve other occurrences' names, contents and draws when adding, removing or reordering a key.
- Address controls and state by occurrence path so opening a door on one floor leaves its counterpart closed.
- Replace one occurrence's contents by key without copying the definition.

## Repetition

Declare the keys, count or spacing once and let the compiler expand the group. Supply spacing along the line or path when length determines the count.

When designing a row, allow zero unless the place needs a member. To declare an empty row whose counted form requires a positive count, use the keyed form if it permits an empty list.

If the contract cannot repeat the subject, give each occurrence its own key and [report the missing capability](principle.md#when-a-capability-is-missing).

Use a finish for a pattern whose members no shot addresses. Declare a brick that an actor removes as a separate occurrence.

## Placement and instancing

Keep each addressable occurrence's identity and frame independent of how the renderer groups equal meshes. Leave batching and draw order to the renderer.
