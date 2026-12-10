# src/production/IAutoMovieProductionCheckValidation.ts#IAutoMovieProductionCheckValidation

## @evidence contracts/development/common.md#meaningful-documentation

The validation callback returns a JSON-serializable SDK report on success or failure. The caller declares source files and other inputs used to prove that the retained result is current.

## @evidence contracts/development/design.md#principled-representation

The validate tag admits a headless check with a report. The runner executes it only when selected for a run and marks stale inputs before reusing the report.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same check consumes camera or other SDK diagnostics without rebuilding their analysis. The existing check receipt retains the result for status, stage gating and JSON output.
