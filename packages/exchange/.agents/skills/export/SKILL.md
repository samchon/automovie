---
name: export
description: Converts generations into portable deliveries with measured losses and qualifies what each recipient imports.
---

# Delivery export

## Report the outcome

Write the file and report every change with its feature, source path, status, destination and evidence. A change that no [loss permission](../../../docs/export.md#read-loss-decisions) allows is a finding beside the files. End without files only when nothing is left to write, the export is canceled, a limit the author stated is passed or the author set `strict`.

Measure a loss on the value a reader decodes, after rounding, quantization or packing. When it was only sampled, leave its bound null.

Release a held generation exactly once, before returning any outcome. Consume each borrowed sample before the next read and copy any values needed beyond it.

## Encode time

Take segments, keys, evaluation times and rebasing from the compiler, and never choose samples or move an authored boundary.

- Never perturb a time to force order. When keys collide, a jump's time has no float32 value or a track breaks the [`CUBICSPLINE` guarantee](../../../docs/export.md#choose-a-clock), deliver the nearest form the format holds and name the difference.
- Give a jump's value to the right side.
- Probe a sampled curve at the quarter points of each interval as well as its midpoint, where a curve can cross its chord. Check every interpolated rotation under the [half-turn rule](../../../docs/export.md#choose-a-clock).

## Qualify a recipient

- Move the delivery out of the directory it was written to, so that a reference to the original location fails.
- Require an untruncated Khronos validator report with zero errors and warnings. Then decode with an independent library and reimport with the reader each consumer uses, playing animation through its mixer.
- Sample keys and interior instants. A recipient's nonlinear conversion, such as focal length from a field of view, can agree at the keys and drift between them.
- Give each tolerance a positive absolute floor in units of the encoded type, or a value near zero fails.
- Model a recipient's defect from its source and require the reading to match the model, so that an upstream repair fails the check until the disclosure changes.
- Damage a delivery so that it stays valid for the validator, and require the check to fail on that property.
- Record reader versions, supported features and unverified paths in the [recipient comparison](../../../docs/export.md#compare-recipient-formats).
