---
name: export
description: Converts pinned generations into portable deliveries with measured losses and qualifies what each recipient imports.
---

# Delivery export

Adopt an existing reader, validator or writer where it keeps the delivery contract. Before adopting one, read its source for what it drops, rounds or only warns about.

Use the [compiler SDK](../../../../../.agents/skills/project/SKILL.md#compiler-ownership) for admission, conversion plans, time rebasing, error measurement and budget decisions.

## Hold a generation

Acquire the generation once and release it exactly once, before returning any outcome. This includes an export that ends without files.

A failed release never replaces the outcome. Report it beside the files or findings. When the operation throws, throw both errors together with the operation's error as the cause.

A pinned source can reuse its sample buffers between reads. Reserve retained streams against the compiler's capture budget, then copy each borrowed sample before the next read. Verify with a source that overwrites one buffer across distinct samples.

Forward source findings through every adapter without replacing them. Test the same faulty request directly and through each adapter.

## Measure the encoded value

Give the compiler the value a reader decodes after float32 rounding, quantization or packing.

State each error in the requested unit where a consumer observes it. Use world-space displacement for geometry, posed displacement for changed skin weights and projected landmarks for cameras.

Bound an element through its interpolation law, as [delivering a model at rest](../../../docs/export.md#deliver-a-model-at-rest) describes for linear triangles. Curved sources and later deformation need their own measurement.

Compare changed coefficients in the same pose, surface, inverse binds and blend as the original.

## Report the outcome

Write the file and report every change with its feature, source path, status, destination and evidence. Report a change that no [loss permission](../../../docs/export.md#read-loss-decisions) allows as a finding beside the files. End without files only when nothing is left to write, the export is cancelled, a limit the author stated is passed or the author set `strict`.

Give sampled evidence a maximum and a witness, and leave its bound null under [interval checks](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval).

Report effects the target cannot carry as separate outcomes, as [cameras and lights](../../../docs/export.md#cameras-and-lights) lists.

## Encode time

Take segments, keys, evaluation times and rebasing from the compiler. Exchange never chooses substitute samples, rebases a segment or changes an authored boundary.

- **Key times:** check that the plan rebases each segment to its own start before conversion and that encoded times strictly increase. Never perturb a time to force order. When two keys still collide, deliver the nearest form the format holds and name the difference.
- **Discontinuities:** evaluate before, at and after each declared boundary with the exact supplied second. Give a jump's value to the right side. When float32 cannot represent the jump's time, encode it at the nearest time it can and name the difference.
- **Cubic keys:** when a track breaks the [`CUBICSPLINE` guarantee](../../../docs/export.md#choose-a-clock), deliver the nearest form and name the difference.
- **Sampled curves:** probe each interval at its quarter points as well as its midpoint, because a curve that crosses its chord at the midpoint hides an error on each side. When rounding moves a key time, compare the encoded curve with the evaluator at both the source and the encoded times. After encoding every channel, replay each curve at the instants sampled for the others and include those residuals in the maximum.
- **Rotations:** check every interpolated rotation under the [half-turn rule](../../../docs/export.md#choose-a-clock), and name each arc the file cannot hold.

## Qualify a recipient

Require an untruncated Khronos validator report with zero errors and warnings. Resolve external resources only from the emitted files. Decode with an independent library and reimport with the reader each consumer uses, playing animation through its mixer. Verify key times and poses under the recipient's [frame mapping](../../../docs/export.md#deliver-a-hard-cut-production).

Keep native importer probes within the [probe limits](../../../../../.agents/skills/development/tooling.md#tooling). Move the delivery out of the directory it was written to before importing, so a reference to the original location fails.

Expect the recipient's own static conversion applied to the value it interpolates. Read both from the recipient's source. Sample both keys and interior instants, because a nonlinear conversion, such as focal length from a field of view, can agree at the keys and drift between them.

State each tolerance in units of the encoded type at the expected magnitude, with a stated absolute floor that keeps it positive as the magnitude approaches zero.

Model each recipient defect from its source. Require the reading to match the model and to deviate from the expectation at some instant, so that an upstream repair fails the check until the disclosure changes.

Damage a delivery so that it stays valid for the validator, for example by swapping two addresses. Require the check to fail on the damaged property, and at the first affected instant when the property is animated.
