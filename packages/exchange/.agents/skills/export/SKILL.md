---
name: export
description: Converts generations into portable deliveries with measured losses and qualifies what each recipient imports.
---

# Delivery export

Before adopting a reader, validator or writer, read its source for what it drops, rounds or only warns about.

## Report the outcome

Write the file and report every change with its feature, source path, status, destination and evidence. Report a change that no [loss permission](../../../docs/export.md#read-loss-decisions) allows as a finding beside the files. End without files only when nothing is left to write, the export is cancelled, a limit the author stated is passed or the author set `strict`.

Measure the value a reader decodes after rounding, quantization or packing, in the unit where a consumer observes it. Leave the bound of sampled evidence null under [interval checks](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval).

Release a held generation exactly once, before returning any outcome. Copy each borrowed sample before the next read.

## Encode time

Take segments, keys, evaluation times and rebasing from the compiler, and never choose substitute samples or change an authored boundary.

Never perturb a time to force order. When keys collide, a jump's time has no float32 value or a track breaks the [`CUBICSPLINE` guarantee](../../../docs/export.md#choose-a-clock), deliver the nearest form the format holds and name the difference. Give a jump's value to the right side.

Probe a sampled curve at the quarter points of each interval as well as its midpoint, because a curve that crosses its chord at the midpoint hides an error on each side. Check every interpolated rotation under the [half-turn rule](../../../docs/export.md#choose-a-clock).

## Qualify a recipient

Require an untruncated Khronos validator report with zero errors and warnings. Decode with an independent library and reimport with the reader each consumer uses, playing animation through its mixer. Move the delivery out of the directory it was written to first, so a reference to the original location fails.

Sample both keys and interior instants, because a recipient's nonlinear conversion, such as focal length from a field of view, can agree at the keys and drift between them. State each tolerance in units of the encoded type at the expected magnitude, with a positive absolute floor.

Model each recipient defect from its source, and require the reading to match the model, so that an upstream repair fails the check until the disclosure changes. Damage a delivery so that it stays valid for the validator, and require the check to fail on the damaged property.
