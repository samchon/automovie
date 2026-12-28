# Occurrences

A definition states what a thing or place is. An occurrence is one use of it at one position under one name. Refer to a registered definition when several occurrences share it, so that an edit reaches all of them.

## Identity

- Identify an occurrence by the path of authored names and keys that leads to it, never by its position in a list.
- Adding, removing or reordering one key must leave the names, contents and draws of the others unchanged. Derive variation from the seed and the key, never from an index.
- Address the controls and state of one occurrence by its path. Opening a door on one floor leaves the same door closed on another.
- Replace the contents of one occurrence at its key. Never copy the definition to change one member.

## Repetition

- State repetition once by its keys, or by a count or spacing along a line or path, and leave the expansion to the compiler. State the spacing when the length determines the number.
- Accept a count of zero as an empty row where the place can lack the row. Give the count a least value above zero only where the place needs a member.
- When the contract cannot repeat a subject, name each occurrence by its own key and report the [missing capability](principle.md#when-a-capability-is-missing).
- Declare a surface pattern whose members no shot addresses, such as brickwork, as a finish. A brick that an actor pulls out is a separate occurrence.

## Placement and instancing

Placement gives an occurrence its identity and frame. Instancing is the renderer's way to draw equal meshes together and changes neither. Never declare batches or draw order, and never merge occurrences that a shot can address, to make drawing cheaper.
