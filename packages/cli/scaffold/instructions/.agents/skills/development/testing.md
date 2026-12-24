# Testing

Test the logic the production adds, on small typed inputs, against the intended behavior and not against its own output.

- Check scripted outcomes across seeds, and state hashes across repeated runs.
- Test a custom model under [construction](../3d-modeling/crafting/construction.md#tests).

## Motion checks

For a custom action, assert timing, contacts, custody, reach, clearance and outcome on stored or synthetic prepared bodies, and the findings of an input that cannot be met. For an installed action, test only how the production uses it.

Judge silhouette, framing, technique and natural timing in the scene or catalog case, and keep unobserved judgments pending.

## Files and runs

Write each case as an exported `test_*` function in a `test_*.ts` file under `test/features/`, or under the glob patterns that `automovie.tests` in `package.json` lists instead. Assert with `node:assert/strict` and keep helpers in other files.

Run `pnpm test`, or select files by name with `--include <term>` or `--exclude <term>`. A run with no matched case fails.

## Type checking

Reuse a running `pnpm run watch`, or start it once at the workspace or standalone production root. Never run `pnpm run lint` while the watch runs. Both run the same compile.

## Finishing a change

Finish with a clean result in the watch and, where the production has tests, in `pnpm test`. Verify the changed behavior in its actual consumer, with the affected stills when a picture changes.
