---
name: verification
description: Checks that a declared place keeps its relations when its names, sizes, counts or contents change, and what it still gives after a fault.
---

# Verification

Trace every helper against [what a primitive or template never holds](../place-design/principle.md#what-a-primitive-or-template-never-holds). Then make each change alone and compare the compiled places.

| Change | What must hold |
| --- | --- |
| Rename the place, a room or a supplied part | Only paths and values drawn from them change |
| Move the whole place or turn it about the vertical | Distances, facings and routes inside it stay equal |
| Raise one input | The result changes where it depends on that input and nowhere else |
| Supply a thing of another size with other inner names | The names of the place stay equal, its neighbors follow the new size, and a misfit is reported |
| Leave out an optional thing | Everything that refers to it goes, and the rest stays |
| Repeat one, two and many times, and zero times where the row may be empty | Each count works without a special declaration |
| Add, remove or reorder a key | The other occurrences keep their names, contents and draws |
| Close one opening | Routes through it stop, and the others remain |
| Open the same door in one of two occurrences | The other door stays closed |

Give one input a [faulty value](../place-design/principle.md#faulty-values) and compare the place with a sound one, in a fresh session and from a kept result. Read the value, the errors and the warnings, and check what stays, what is absent and where each finding stands. A failed `stage` or `scene` has `value: null` and grants no live handle, so read its `motion`.

Measure an approximated frame or size within `IAutoMovieVisualApproximationPolicy`. Take a position relative to the extent of the feature that stands there and a size relative to itself, never to the room, the scene or the distance from the origin.

At N and 2N occurrences, require one declaration and one preparation per demanded definition. Edit one occurrence and require no preparation for independent occurrences. Include a control that repeats the work and exceeds the bound.

In this repository, prove these checks by focused unit tests and report the appearance as unverified. The tests prove declarations and no picture. A change that can alter a realistic person also needs the inspection that `@automovie/human` prescribes.

Restore a broken viewer or capture at its owner before judging a picture. In a production, then inspect the place under the project's visual debugging instructions.
