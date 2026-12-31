# Report the outcome

Return the files with their losses and findings. Withhold files only when nothing usable remains, the source revision no longer matches, export is canceled, an author's limit is exceeded or strict mode requires refusal.

## glTF and GLB

For each change, report the feature, source path, status, destination and supporting evidence. Report each change without [loss permission](../../../docs/export.md#read-loss-decisions) as a finding.

Measure loss on the value a reader decodes after rounding, quantization or packing. Leave the bound `null` when sampling is the only evidence.

In strict mode, clear loss permissions and refuse at the first stage with a finding.

## OpenTimelineIO

List losses in clip order, then marker order. Give each loss its kind, input path and effect on the cut. In strict mode, refuse a cut with any loss or finding.
