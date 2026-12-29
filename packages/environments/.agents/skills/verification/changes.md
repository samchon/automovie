# Verify a changed place

Trace helpers against the [declaration exclusions](../place-design/principle.md#what-a-primitive-or-template-never-holds). Make each edit separately. Check its expected effect in the compiled place and verify that independent results stay unchanged.

| Change | Expected result |
| --- | --- |
| Rename a place, room or supplied part | Paths use the new name. Values derived from those paths follow the renamed paths |
| Translate the place or rotate it about the vertical | The place follows the transform and preserves internal distances, relative facings and routes |
| Vary each input where it has an effect | Each dependent result changes as declared, such as a chair moving by the increase in its gap from a desk |
| Resize a supplied object | Public place names persist and dependent placements preserve their declared relations. The compiler reports each [misfit](../place-design/slots.md#preserve-a-misfit) |
| Replace an object with one that uses different internal names | Public place names and controls still work without references to private names |
| Change a published name and update its [slot mapping](../place-design/slots.md#specify-the-fit) | The same slot role reaches the renamed port, site or control |
| Omit an optional object | Only the object and its dependents disappear |
| Repeat once, twice, many times and zero times where allowed | The same declaration produces exactly the requested number of occurrences |
| Add, remove or reorder a key | The resulting keys match the request, including any specified order. Retained occurrences keep their names, contents and draws |
| Close a passable opening | Routes can no longer cross it and independent routes remain usable |
| Open one of two initially closed copies of a door | The addressed door opens and the other stays closed |

## Visual limits

Apply `IAutoMovieVisualApproximationPolicy` only to visual approximations in the composed result. Preserve exact requirements and tighter caller limits.

Measure the shortest angle between orientations, including twist unless twist is unconstrained. Measure displacement against the feature's local extent and size error against its reference size.

For a zero reference, document a positive extent of the feature or its owner. Never substitute room size, scene size or distance from the world origin.
