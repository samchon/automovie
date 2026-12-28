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
- Replace each supplied part by one of another size and other inner names. The thing must keep its public names and follow the new size, and a missing port must be reported at that part.

In this repository, prove these checks by focused unit tests and report the appearance as unverified. The `capture` and `inspect` scripts skip the type check, so check a changed tool with the repository's test type check before trusting its output.

In a production, then inspect and correct the form under the project's visual debugging instructions. Judge its proportions, construction, joins and travel against the real subject. Draw each moving part at both ends and the middle of its travel.
