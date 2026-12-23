# Testing

Test the production logic the change adds or affects using small typed inputs. Derive expectations from the intended behavior or a reference independent of the implementation. Check both sides of a boundary when one side must refuse.

- Check scripted outcomes across seeds, and state hashes across repeated runs.
- Test a rule or table on its own input domain.
- Test a custom model's finished form and its dimensions under [construction](../3d-modeling/crafting/construction.md#tests).
- Check authored data with the installed validators.

## Motion checks

Test refusals, timing, custody, contact continuity, reach, clearance and camera coverage. For a custom action, assert timing, contacts and outcome on stored or synthetic prepared bodies. For an installed action, test how the production uses it.

Inspect silhouette, framing, skilled technique and natural timing in the scene or catalog case. Inspect under [capture timing](../visual-debugging/capture.md#times) and keep unobserved judgments pending.

## Real code

Exercise real code at the boundary named in the test. Keep internals intact. Use recordings as inputs only where the boundary accepts them.

## Files and runs

Write each case as an exported `test_*` function in a `test_*.ts` file under `test/features/`. Assert with `node:assert/strict`. Keep helpers in other files, such as under `test/helpers/`.

To keep tests elsewhere, list the glob patterns of the test files as `automovie.tests` in `package.json`. The list replaces the default, and each file it finds needs a case.

Run `pnpm test`, or select files by name with `pnpm test --include <term>` or `--exclude <term>`. A run with no matched case fails, as does an import or test failure. Report the executed cases and totals.

## Type checking

Reuse a running `pnpm run watch`. If none is running, start it once at the workspace root or standalone production root. Never run `pnpm run lint` while the watch runs. Both run the same compile.

## Finishing a change

Finish with a clean result in the running `pnpm run watch` and with `pnpm test` in the production.

Verify preserved and changed behavior in its actual consumer. Inspect the affected stills when a change alters a picture.
