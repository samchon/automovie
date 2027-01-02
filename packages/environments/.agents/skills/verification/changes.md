# Verify a changed place

Trace helpers against the [declaration exclusions](../place-design/principle.md#what-a-primitive-or-template-never-holds). Make each edit separately, checking its expected effect in the compiled place and verifying that independent results stay unchanged.

| Change | Expected result |
| --- | --- |
| Rename a place, room or supplied part | Paths use the new name and values derived from those paths follow it |
| Translate the place or rotate it about the vertical | The place follows the transform and preserves internal distances, relative facings and routes |
| Vary each input where it has an effect | Each dependent result changes as declared |
| Resize a supplied object | Public place names persist, dependent placements preserve declared relations and the compiler reports each [misfit](../place-design/slots.md#preserve-a-misfit) |
| Replace an object with one using different internal names | Public place names and controls keep working without private-name references |
| Change a published name and update its [slot mapping](../place-design/slots.md#specify-the-fit) | The same slot role reaches the renamed port, site or control |
| Omit an optional object | Only the object and its dependents disappear |
| Repeat once, twice, many times and zero times where allowed | The same declaration produces exactly the requested count of occurrences |
| Add, remove or reorder a key | Resulting keys match the request and order, while retained occurrences keep their names, contents and draws |
| Close a passable opening | Routes cannot cross it while independent routes stay usable |
| Open one of two initially closed copies of a door | The addressed door opens and the other stays closed |
| Move and turn a carrier during a hold | A direct seek preserves the same local attachment as forward playback, and release preserves the last attached world pose |

## Visual limits

Apply `IAutoMovieVisualApproximationPolicy` only to visual approximations in the composed result. Limit shortest orientation difference to 0.5 degrees (including twist unless unconstrained), local-frame displacement to 0.5% of the feature's local extent and absolute size error to 0.5% of reference size.

For a zero reference, document a positive characteristic extent of the feature or its owner without substituting room size, scene size or distance from the world origin. Preserve exact requirements and tighter caller limits.
