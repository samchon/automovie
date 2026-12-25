# Testing

Test added or affected production logic in real code on small typed inputs, deriving expectations from intended behavior or independent references:

- Check scripted outcomes across seeds and state hashes across repeated runs.
- Test custom models and their bands under [construction](../3d-modeling/crafting/construction.md#tests).
- Validate authored data with installed validators.

## Motion checks

Test unmeetable-input findings, timing, custody, contact continuity, reach, clearance and camera coverage. For custom actions, assert timing, contacts and outcomes on stored or synthetic prepared bodies; for installed actions, test production usage. Judge silhouette, framing, technique and timing in the scene or catalog case, keeping unobserved checks pending.

## Files and runs

Export each case as `test_*` in `test_*.ts` under `test/features/` (or `automovie.tests` globs in `package.json`), asserting with `node:assert/strict` and keeping helpers in separate files. Run `pnpm test` (filtering with `--include <term>` or `--exclude <term>`; zero matches fail) and report executed cases and totals.

## Type checking

Reuse a running `pnpm run watch` or start it once at the workspace or standalone root; never run `pnpm run lint` concurrently with watch.

## Finishing a change

Finish with a clean watch and passing `pnpm test`, verifying changed and preserved behavior in its actual consumer (and affected stills when pictures change).
