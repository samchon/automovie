# Write a primitive

Declare one spatial outcome shared by different places. Reuse an existing primitive when only values change.

Follow [place declarations](principle.md) for every input: specify units, local frame and the meaning of omission, require an observable effect for each input, and exclude meaningless combinations by type.

Publish only the names of rooms, supports, openings, stops and regions used by other declarations; keep internal names free to change.

| Outcome | Declare | Caller supplies |
| --- | --- | --- |
| Opening | Wall, position and cut shape | One part when a fill is required, none for a deliberate void |
| Route | Ends, course and clear section | Vehicle or walker |

State required clear space explicitly. Never move or remove a piece to create clearance.

## Place the files

Group primitives by outcome and name each for its result without naming a kind of place. Follow the [file layout and call boundaries](files.md).
