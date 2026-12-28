---
name: verification
description: Checks declarations and finished geometry.
---

# Verification

- Trace each number to a parameter, an authored proportion or a relation that holds across the family, and apply the [bypass and motion rules](../construction/principle.md) to every helper and callback.
- Recover dimensions independently from finished surfaces across contrasting proportions. Trace each changed dimension through the joints, sites and silhouette in both forms.
- Compare both [detail modes](../construction/family.md#visual-detail) at the same seed, dimensions and joint poses. Verify the physical result is identical through the full travel. Measure the silhouette on the surface drawn in `"high"` detail, and check that it follows the declared profiles at each size.
- Measure separation after placement. Check each join for gaps and inset beyond the declared depth. Mark a pair undecided if its bounds straddle the minimum and unverified if skipped.
- Exercise each advertised use through the full travel of its joints with the intended counterpart. Check the swept solids of crossing parts, including material beyond the contact sites.
- Measure an approximated frame or size within `IAutoMovieVisualApproximationPolicy`. Take a position relative to the extent of the feature that stands there and a size relative to itself, never to the whole thing, the scene or the distance from the origin.
- Read the value, the errors and the warnings of a faulty declaration beside a sound one. Compare what stays, what is absent and where each finding stands, in a fresh session and in a kept result. A failed `stage` or `scene` has `value: null` and grants no live handle, so read its `motion`.

Make each change alone and compare the compiled things.

| Change | What must hold |
| --- | --- |
| Raise one input | The result changes where it depends on that input and nowhere else |
| Give a number, then a named dimension of the same value | Joints, controls, sites, solids, mass and findings are equal |
| Set each joint to both limits and the middle of its travel | The free side moves the declared way, and its sites follow |
| Mirror the use | Sites and joints change sides, and each sign follows the declared mirrored pairs |
| Turn the parent | Each axis stays in the frame of its ports |
| Supply a part of another size with other inner names | The thing keeps its public names and follows the new size, and a missing port is reported at that part |
| Remove an optional part | Its mass, limits, sites and controls go with it, and the rest stays |

When a thing is rebuilt from other primitives or a template, compare it with the previous declaration at the same inputs and seed. Cover its solids, bounds, ports, sites, controls, joints with axis and range, couplings, mirrored pairs, masses, centers of mass, materials, soft parts, drag, rebound, fracture, clearances, limits, seeded values and findings. Name each intended difference with its cause. The comparison finds losses and proves no promise.

In this repository, prove these checks by focused unit tests and report the appearance as unverified. The tests prove declarations and no picture. A change that can alter a realistic person also needs the inspection that `@automovie/human` prescribes.

Restore a broken viewer or capture at its owner before judging a picture. The `capture` and `inspect` scripts skip the type check, so check a changed tool with the repository's test type check before trusting its output.

In a production, then inspect and correct the form under the project's visual debugging instructions. Judge its proportions, construction, joins and travel against the real subject. Draw each moving part at both ends and the middle of its travel.
