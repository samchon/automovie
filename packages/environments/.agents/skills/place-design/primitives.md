# Write a primitive

Choose one spatial outcome shared by different places, such as a passage between supports. Reuse an existing primitive if only the values change.

Follow the [declaration rules](principle.md) for every input. Specify units, local frame and the meaning of omission. Require an observable effect for each input. Exclude meaningless combinations by type.

Publish only the names of rooms, supports, openings, stops and regions that other declarations use. Keep internal names free to change.

| Outcome | Declare | Caller supplies |
| --- | --- | --- |
| Opening | Wall, position and cut shape | One part when a fill is required, none for a deliberate void |
| Route | Ends, course and clear section | Vehicle or walker |

State required clear space explicitly. Never move or remove a piece to create it.

## Place the files

Group primitives by outcome and name each for its result without naming a kind of place. Follow the [file layout and call boundaries](files.md).
