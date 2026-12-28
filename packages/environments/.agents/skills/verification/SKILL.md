---
name: verification
description: Checks that a declared place keeps its relations when its names, sizes, counts or contents change.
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

Count the work of repetition at N and 2N occurrences of one definition. The declaration must hold one definition, and the compiler must prepare it once. Changing one occurrence must not prepare the others again. Include a control that repeats the work and exceeds the bound.

In this repository, prove these checks by focused unit tests and report the appearance as unverified. In a production, then inspect the place under the project's visual debugging instructions.
