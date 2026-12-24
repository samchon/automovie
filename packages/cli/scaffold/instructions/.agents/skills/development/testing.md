# Testing

Test the production logic the change adds or affects, in real code and on small typed inputs. Derive expectations from the intended behavior or a reference independent of the implementation.

- Check scripted outcomes across seeds, and state hashes across repeated runs.
- Test a custom model's finished form and its dimensions under [construction](../3d-modeling/crafting/construction.md#tests).
- Check authored data with the installed validators.

## Motion checks

Test the findings of an input that cannot be met, timing, custody, contact continuity, reach, clearance and camera coverage. For a custom action, assert timing, contacts and outcome on stored or synthetic prepared bodies. For an installed action, test how the production uses it.

Judge silhouette, framing, technique and natural timing in the scene or catalog case, and keep unobserved judgments pending.

## Files and runs

Write each case as an exported `test_*` function in a `test_*.ts` file under `test/features/`, or under the glob patterns that `automovie.tests` in `package.json` lists instead. Assert with `node:assert/strict` and keep helpers in other files.

Run `pnpm test`, or select files by name with `--include <term>` or `--exclude <term>`. A run with no matched case fails. Report the executed cases and totals.

## Type checking

Reuse a running `pnpm run watch`, or start it once at the workspace or standalone production root. Never run `pnpm run lint` while the watch runs. Both run the same compile.

## Finishing a change

Finish with a clean result in the watch and with `pnpm test` in the production. Verify preserved and changed behavior in its actual consumer, with the affected stills when a picture changes.
