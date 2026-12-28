---
name: export
description: Converts generations into portable deliveries with measured losses and qualifies what each recipient imports.
---

# Delivery export

## Report the outcome

Write the file. For each change, report its feature, source path, status, destination and evidence. Report a change without [loss permission](../../../docs/export.md#read-loss-decisions) as a finding alongside the files. Return no files only if nothing remains to write, export is canceled, an author's limit is exceeded or the author set `strict`.

Measure loss on the value a reader decodes after rounding, quantization or packing. Leave the bound null if sampling is the only evidence.

Release a held generation exactly once, before returning any outcome. Consume each borrowed sample before the next read and copy any values needed beyond it.

## Encode time

Take segments, keys, evaluation times and rebasing from the compiler. Keep authored boundaries fixed. Apply the [clock rules](../../../docs/export.md#choose-a-clock) to each encoded track.

- Never perturb a time to force order. When keys collide, a jump's time has no float32 value or a track breaks the `CUBICSPLINE` guarantee, deliver the nearest form the format holds and name the difference.
- Give a jump's value to the right side.
- Probe a sampled curve at the quarter points of each interval as well as its midpoint, where a curve can cross its chord. Check every interpolated rotation under the half-turn rule.

## Qualify a recipient

Test both glTF and GLB. Run Render's [export suites](../../../../render/src/internal/export-gltf) to check reimport through Three.js.

- Move the delivery to another directory to expose references to its original location.
- Require an untruncated Khronos validator report with zero errors and warnings. Then decode with an independent library and reimport with the reader each consumer uses, playing animation through its mixer.
- Sample keys and interior instants. A recipient's nonlinear conversion, such as focal length from a field of view, can agree at the keys and drift between them.
- For approximate comparisons near zero, justify a positive absolute tolerance in the encoded units. Preserve exact values where required.
- Model a recipient's defect from its source. Require the reading to match that model so an upstream fix fails the check until the disclosure changes.
- Damage one property of a delivery while keeping it valid for the validator. Require the check to fail on that property.
- Record reader versions, supported features and unverified paths in the [recipient comparison](../../../docs/export.md#compare-recipient-formats).
