# Testing

Follow the [workflow](workflow.md) across every affected production and shared module. Write all new and affected tests with small typed inputs. Derive expectations from intended behavior or independent references.

Preserve exact requirements. Never fit a tolerance to a failing result.

- Check [spatial approximation errors](../optimization/spatial-error.md) independently of staging constraints.
- When checking a staging constraint, use the statement's tolerance for the quantity or, if omitted, the staging default.
- Check scripted outcomes across seeds and state hashes across repeated runs.
- Test custom models and their bands under [construction](../3d-modeling/crafting/construction.md#tests).
- Validate authored data with installed validators.

## Motion checks

Check findings for impossible inputs. Test timing, custody, contact continuity, reach, clearance and camera coverage.

- For custom actions, assert timing, contacts and outcomes on stored or synthetic prepared bodies.
- For installed actions, test how the production uses them.
- Compare [direct seeks and continuous playback](../motion/playback.md#passage-review) on moving anchors and at cuts. Check that an unrelated gesture leaves the incoming placement unchanged.

Judge silhouette, framing, technique and timing in the scene or catalog case. Keep unobserved checks pending.

## Files and runs

Export each case as `test_*` in `test_*.ts` under `test/features/` (or `automovie.tests` globs in `package.json`). Assert with `node:assert/strict`. Keep helpers in separate files.

During verification, run `pnpm test` and report executed cases and totals. To filter, use `--include <term>` or `--exclude <term>`. Treat zero matches as failure.

## Type checking

During verification, reuse a running `pnpm run watch` or start it once at the workspace or standalone root. Never run `pnpm run lint` concurrently with watch.

## Finishing a change

Verify changed and preserved behavior in the actual consumer. Inspect affected views at rest and in motion. Finish with a clean watch and passing `pnpm test`.
